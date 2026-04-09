const CLOB_BASE = "https://clob.polymarket.com";
const GAMMA_BASE = "https://gamma-api.polymarket.com";

export type PolymarketCredentials = {
  apiKey: string;
  secret: string;
  passphrase: string;
};

export type PolymarketEvent = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  end_date: string;
  markets: PolymarketMarket[];
};

export type PolymarketMarket = {
  id: string;
  question: string;
  condition_id: string;
  slug: string;
  tokens: { token_id: string; outcome: string; price: number }[];
  volume: number;
  active: boolean;
  closed: boolean;
  end_date_iso: string;
  category: string;
  event_slug: string;
};

export type PolymarketPosition = {
  market_id: string;
  condition_id: string;
  token_id: string;
  outcome: string;
  size: number;
  avg_price: number;
  current_price: number;
  pnl: number;
};

export type PolymarketOrderbook = {
  token_id: string;
  bids: { price: number; size: number }[];
  asks: { price: number; size: number }[];
  midpoint: number;
  spread: number;
};

export type PolymarketTrade = {
  id: string;
  market_id: string;
  side: "BUY" | "SELL";
  outcome: string;
  size: number;
  price: number;
  timestamp: string;
};

function clobHeaders(creds: PolymarketCredentials): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "POLY_API_KEY": creds.apiKey,
    "POLY_SIGNATURE": creds.secret,
    "POLY_PASSPHRASE": creds.passphrase,
    "POLY_TIMESTAMP": Math.floor(Date.now() / 1000).toString(),
  };
}

async function gammaFetch<T>(path: string): Promise<T> {
  const url = `${GAMMA_BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Polymarket Gamma API ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

async function clobFetch<T>(
  path: string,
  creds: PolymarketCredentials,
  method = "GET"
): Promise<T> {
  const url = `${CLOB_BASE}${path}`;
  const headers = clobHeaders(creds);

  const res = await fetch(url, { method, headers, next: { revalidate: 60 } });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Polymarket CLOB API ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

// --- Public market data (no auth needed) ---

export async function getPolymarketEvents(
  options: { limit?: number; active?: boolean; tag?: string } = {}
): Promise<PolymarketEvent[]> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", options.limit.toString());
  if (options.active !== undefined) params.set("active", options.active.toString());
  if (options.tag) params.set("tag", options.tag);

  const query = params.toString();
  return gammaFetch<PolymarketEvent[]>(`/events${query ? `?${query}` : ""}`);
}

export async function getPolymarketMarkets(
  options: { limit?: number; active?: boolean } = {}
): Promise<PolymarketMarket[]> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", options.limit.toString());
  if (options.active !== undefined) params.set("active", options.active.toString());

  const query = params.toString();
  return gammaFetch<PolymarketMarket[]>(`/markets${query ? `?${query}` : ""}`);
}

export async function getPolymarketMarket(idOrSlug: string): Promise<PolymarketMarket> {
  return gammaFetch<PolymarketMarket>(`/markets/${idOrSlug}`);
}

export async function getPolymarketOrderbook(tokenId: string): Promise<PolymarketOrderbook> {
  const data = await clobFetch<PolymarketOrderbook>(
    `/book?token_id=${tokenId}`,
    // Orderbook is public — dummy creds
    { apiKey: "", secret: "", passphrase: "" }
  );
  return data;
}

export async function getPolymarketPriceHistory(
  tokenId: string,
  options: { interval?: string; fidelity?: number } = {}
): Promise<{ t: number[]; p: number[] }> {
  const params = new URLSearchParams({ token_id: tokenId });
  if (options.interval) params.set("interval", options.interval);
  if (options.fidelity) params.set("fidelity", options.fidelity.toString());

  return clobFetch<{ t: number[]; p: number[] }>(
    `/prices-history?${params.toString()}`,
    { apiKey: "", secret: "", passphrase: "" }
  );
}

// --- Authenticated endpoints ---

export async function getPolymarketPositions(
  creds: PolymarketCredentials
): Promise<PolymarketPosition[]> {
  return clobFetch<PolymarketPosition[]>("/positions", creds);
}

export async function getPolymarketTrades(
  creds: PolymarketCredentials,
  options: { limit?: number } = {}
): Promise<PolymarketTrade[]> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", options.limit.toString());

  const query = params.toString();
  return clobFetch<PolymarketTrade[]>(`/trades${query ? `?${query}` : ""}`, creds);
}

export async function testPolymarketConnection(creds: PolymarketCredentials): Promise<boolean> {
  try {
    await getPolymarketPositions(creds);
    return true;
  } catch {
    return false;
  }
}
