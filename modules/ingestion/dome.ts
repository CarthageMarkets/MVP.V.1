import { DomeClient } from "@dome-api/sdk";
import type {
  PolymarketMarketInfo,
  KalshiMarketInfo,
  GetPositionsParams,
} from "@dome-api/sdk";
import type { Market } from "@/modules/edge/markets";

export type DomeConfig = {
  apiKey: string;
};

function createClient(config: DomeConfig): DomeClient {
  return new DomeClient({ apiKey: config.apiKey });
}

// --- Polymarket markets via Dome ---

export async function getDomePolymarketMarkets(
  config: DomeConfig,
  options: { limit?: number; status?: "open" | "closed" } = {}
): Promise<Market[]> {
  const client = createClient(config);
  const res = await client.polymarket.markets.getMarkets({
    limit: options.limit ?? 50,
    status: options.status ?? "open",
  });

  return res.markets.map((m: PolymarketMarketInfo) => ({
    id: `poly-${m.condition_id}`,
    ticker: m.market_slug,
    title: m.title,
    event: m.market_slug,
    category: mapCategory(m.tags?.[0] ?? ""),
    exchange: "polymarket" as const,
    yesPrice: 0.5, // Prices require per-token lookup via getMarketPrice
    noPrice: 0.5,
    volume: m.volume_total,
    status: m.status as Market["status"],
    expiresAt: m.end_time ? new Date(m.end_time * 1000).toISOString() : "",
  }));
}

// --- Kalshi markets via Dome ---

export async function getDomeKalshiMarkets(
  config: DomeConfig,
  options: { limit?: number } = {}
): Promise<Market[]> {
  const client = createClient(config);
  const res = await client.kalshi.markets.getMarkets({
    limit: options.limit ?? 50,
    status: "open",
  });

  return res.markets.map((m: KalshiMarketInfo) => ({
    id: `kalshi-${m.market_ticker}`,
    ticker: m.market_ticker,
    title: m.title,
    event: m.event_ticker,
    category: mapCategory(m.event_ticker),
    exchange: "kalshi" as const,
    yesPrice: m.last_price / 100,
    noPrice: (100 - m.last_price) / 100,
    volume: m.volume,
    status: m.status as Market["status"],
    expiresAt: m.close_time ? new Date(m.close_time * 1000).toISOString() : "",
  }));
}

// --- Wallet / Positions via Dome ---

export type DomeWalletPnL = {
  pnlOverTime: { timestamp: number; pnlToDate: number }[];
  granularity: string;
  walletAddress: string;
};

export async function getDomeWalletPnL(
  config: DomeConfig,
  walletAddress: string,
  granularity: "day" | "week" | "month" | "year" | "all" = "all"
): Promise<DomeWalletPnL> {
  const client = createClient(config);
  const res = await client.polymarket.wallet.getWalletPnL({
    wallet_address: walletAddress,
    granularity,
  });

  return {
    pnlOverTime: res.pnl_over_time.map((p) => ({
      timestamp: p.timestamp,
      pnlToDate: p.pnl_to_date,
    })),
    granularity: res.granularity,
    walletAddress: res.wallet_address,
  };
}

export async function getDomeWallet(
  config: DomeConfig,
  walletAddress: string
) {
  const client = createClient(config);
  try {
    return await client.polymarket.wallet.getWallet({
      eoa: walletAddress,
      with_metrics: true,
    });
  } catch {
    return null;
  }
}

export async function getDomePositions(
  config: DomeConfig,
  walletAddress: string
) {
  const client = createClient(config);
  const params: GetPositionsParams = {
    wallet_address: walletAddress,
    limit: 100,
  };
  return client.polymarket.wallet.getPositions(params);
}

// --- Market price via Dome ---

export async function getDomeMarketPrice(
  config: DomeConfig,
  tokenId: string
): Promise<{ yesPrice: number; noPrice: number } | null> {
  const client = createClient(config);
  try {
    const res = await client.polymarket.markets.getMarketPrice({
      token_id: tokenId,
    });
    return { yesPrice: res.price, noPrice: 1 - res.price };
  } catch {
    return null;
  }
}

// --- Kalshi market price via Dome ---

export async function getDomeKalshiMarketPrice(
  config: DomeConfig,
  marketTicker: string
): Promise<{ yesPrice: number; noPrice: number } | null> {
  const client = createClient(config);
  try {
    const res = await client.kalshi.markets.getMarketPrice({
      market_ticker: marketTicker,
    });
    return {
      yesPrice: res.yes.price / 100,
      noPrice: res.no.price / 100,
    };
  } catch {
    return null;
  }
}

// --- Candlestick data via Dome ---

export type DomeCandlestick = {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export async function getDomeCandlesticks(
  config: DomeConfig,
  conditionId: string,
  options: { interval?: 1 | 60 | 1440; startTime?: number; endTime?: number } = {}
): Promise<DomeCandlestick[]> {
  const client = createClient(config);
  const now = Math.floor(Date.now() / 1000);
  try {
    const res = await client.polymarket.markets.getCandlesticks({
      condition_id: conditionId,
      interval: options.interval ?? 1440,
      start_time: options.startTime ?? now - 30 * 86400,
      end_time: options.endTime ?? now,
    });

    // Each candlestick tuple is [CandlestickData[], TokenMetadata]
    // Flatten all data points from all tokens
    const points: DomeCandlestick[] = [];
    for (const tuple of res.candlesticks) {
      const dataPoints = tuple[0];
      for (const d of dataPoints) {
        points.push({
          timestamp: d.end_period_ts,
          open: d.price.open,
          high: d.price.high,
          low: d.price.low,
          close: d.price.close,
          volume: d.volume,
        });
      }
    }
    return points;
  } catch {
    return [];
  }
}

// --- Test connection ---

export async function testDomeConnection(config: DomeConfig): Promise<boolean> {
  try {
    const client = createClient(config);
    await client.polymarket.markets.getMarkets({ limit: 1 });
    return true;
  } catch {
    return false;
  }
}

// --- Helpers ---

function mapCategory(cat: string): Market["category"] {
  const lower = cat.toLowerCase();
  if (lower.includes("politic") || lower.includes("elect")) return "Politics";
  if (lower.includes("econ") || lower.includes("financ") || lower.includes("fed")) return "Economics";
  if (lower.includes("crypto") || lower.includes("bitcoin") || lower.includes("btc")) return "Crypto";
  if (lower.includes("sport") || lower.includes("nba") || lower.includes("nfl")) return "Sports";
  if (lower.includes("climate") || lower.includes("weather")) return "Climate";
  if (lower.includes("tech") || lower.includes("ai")) return "Tech";
  if (lower.includes("geo") || lower.includes("world") || lower.includes("war")) return "Geopolitics";
  return "Politics";
}
