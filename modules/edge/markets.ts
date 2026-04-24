export type Exchange = "kalshi" | "polymarket";

export type MarketStatus = "open" | "closed" | "settled";

export type MarketCategory =
  | "Politics"
  | "Economics"
  | "Crypto"
  | "Sports"
  | "Climate"
  | "Tech"
  | "Geopolitics";

export type Market = {
  id: string;
  ticker: string;
  title: string;
  event: string;
  category: MarketCategory;
  exchange: Exchange;
  yesPrice: number;
  noPrice: number;
  volume: number;
  status: MarketStatus;
  expiresAt: string;
  externalUrl?: string;
  live?: boolean;
};

export type MarketSort =
  | "volume_desc"
  | "volume_asc"
  | "end_soon"
  | "end_late"
  | "yes_desc"
  | "yes_asc";

const kalshiMarkets: Market[] = [
  {
    id: "k-001",
    ticker: "PRES-2028-DEM",
    title: "Democratic nominee wins 2028 presidential election",
    event: "2028 Presidential Election",
    category: "Politics",
    exchange: "kalshi",
    yesPrice: 0.47,
    noPrice: 0.53,
    volume: 14_520_000,
    status: "open",
    expiresAt: "2028-11-03T00:00:00Z",
  },
  {
    id: "k-002",
    ticker: "FED-RATE-JUN26",
    title: "Fed cuts rates at June 2026 meeting",
    event: "Fed Rate Decision June 2026",
    category: "Economics",
    exchange: "kalshi",
    yesPrice: 0.62,
    noPrice: 0.38,
    volume: 8_340_000,
    status: "open",
    expiresAt: "2026-06-18T00:00:00Z",
  },
  {
    id: "k-003",
    ticker: "BTC-100K-Q2",
    title: "Bitcoin above $100K on June 30, 2026",
    event: "Bitcoin Price Q2 2026",
    category: "Crypto",
    exchange: "kalshi",
    yesPrice: 0.41,
    noPrice: 0.59,
    volume: 5_120_000,
    status: "open",
    expiresAt: "2026-06-30T00:00:00Z",
  },
  {
    id: "k-004",
    ticker: "RECESSION-2026",
    title: "US enters recession in 2026",
    event: "US Recession 2026",
    category: "Economics",
    exchange: "kalshi",
    yesPrice: 0.28,
    noPrice: 0.72,
    volume: 11_800_000,
    status: "open",
    expiresAt: "2026-12-31T00:00:00Z",
  },
  {
    id: "k-005",
    ticker: "NBA-FINALS-26",
    title: "Celtics win 2026 NBA Finals",
    event: "2026 NBA Finals",
    category: "Sports",
    exchange: "kalshi",
    yesPrice: 0.31,
    noPrice: 0.69,
    volume: 2_450_000,
    status: "open",
    expiresAt: "2026-06-22T00:00:00Z",
  },
  {
    id: "k-006",
    ticker: "CPI-APR26-GT3",
    title: "April 2026 CPI year-over-year > 3%",
    event: "CPI April 2026",
    category: "Economics",
    exchange: "kalshi",
    yesPrice: 0.35,
    noPrice: 0.65,
    volume: 4_670_000,
    status: "open",
    expiresAt: "2026-05-14T00:00:00Z",
  },
  {
    id: "k-007",
    ticker: "UKRAINE-CEASE-Q2",
    title: "Ukraine ceasefire agreement before July 2026",
    event: "Ukraine Conflict Resolution",
    category: "Geopolitics",
    exchange: "kalshi",
    yesPrice: 0.18,
    noPrice: 0.82,
    volume: 3_210_000,
    status: "open",
    expiresAt: "2026-07-01T00:00:00Z",
  },
];

const polymarketMarkets: Market[] = [
  {
    id: "p-001",
    ticker: "POLY-PRES-28",
    title: "Republican wins 2028 presidential election",
    event: "2028 Presidential Election",
    category: "Politics",
    exchange: "polymarket",
    yesPrice: 0.52,
    noPrice: 0.48,
    volume: 22_100_000,
    status: "open",
    expiresAt: "2028-11-03T00:00:00Z",
  },
  {
    id: "p-002",
    ticker: "POLY-ETH-5K",
    title: "ETH above $5,000 on June 30, 2026",
    event: "Ethereum Price Q2 2026",
    category: "Crypto",
    exchange: "polymarket",
    yesPrice: 0.23,
    noPrice: 0.77,
    volume: 6_780_000,
    status: "open",
    expiresAt: "2026-06-30T00:00:00Z",
  },
  {
    id: "p-003",
    ticker: "POLY-FED-JUL",
    title: "Fed holds rates at July 2026 meeting",
    event: "Fed Rate Decision July 2026",
    category: "Economics",
    exchange: "polymarket",
    yesPrice: 0.55,
    noPrice: 0.45,
    volume: 4_150_000,
    status: "open",
    expiresAt: "2026-07-30T00:00:00Z",
  },
  {
    id: "p-004",
    ticker: "POLY-AI-AGI-26",
    title: "Major lab announces AGI breakthrough in 2026",
    event: "AGI Timeline",
    category: "Tech",
    exchange: "polymarket",
    yesPrice: 0.08,
    noPrice: 0.92,
    volume: 9_430_000,
    status: "open",
    expiresAt: "2026-12-31T00:00:00Z",
  },
  {
    id: "p-005",
    ticker: "POLY-TEMP-1.5",
    title: "2026 global avg temp exceeds 1.5C above pre-industrial",
    event: "Climate Records 2026",
    category: "Climate",
    exchange: "polymarket",
    yesPrice: 0.71,
    noPrice: 0.29,
    volume: 1_890_000,
    status: "open",
    expiresAt: "2027-01-15T00:00:00Z",
  },
  {
    id: "p-006",
    ticker: "POLY-BTC-150K",
    title: "Bitcoin above $150K by end of 2026",
    event: "Bitcoin Price 2026",
    category: "Crypto",
    exchange: "polymarket",
    yesPrice: 0.15,
    noPrice: 0.85,
    volume: 7_620_000,
    status: "open",
    expiresAt: "2026-12-31T00:00:00Z",
  },
  {
    id: "p-007",
    ticker: "POLY-CHINA-TW",
    title: "China military action against Taiwan in 2026",
    event: "Taiwan Strait Tensions",
    category: "Geopolitics",
    exchange: "polymarket",
    yesPrice: 0.04,
    noPrice: 0.96,
    volume: 5_340_000,
    status: "open",
    expiresAt: "2026-12-31T00:00:00Z",
  },
];

export function getMarkets(exchange?: Exchange, category?: MarketCategory): Market[] {
  let markets = [...kalshiMarkets, ...polymarketMarkets];

  if (exchange) {
    markets = markets.filter((m) => m.exchange === exchange);
  }

  if (category) {
    markets = markets.filter((m) => m.category === category);
  }

  return sortMarkets(markets, "volume_desc");
}

export function getCategories(): MarketCategory[] {
  return ["Politics", "Economics", "Crypto", "Sports", "Climate", "Tech", "Geopolitics"];
}

export function formatVolume(volume: number): string {
  if (volume >= 1_000_000) return `$${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000) return `$${(volume / 1_000).toFixed(0)}K`;
  return `$${volume}`;
}

export function formatPrice(price: number): string {
  return `${(price * 100).toFixed(0)}¢`;
}

function timeValue(iso: string): number {
  const value = new Date(iso).getTime();
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}

export function sortMarkets(markets: Market[], sort: MarketSort): Market[] {
  const copy = [...markets];
  switch (sort) {
    case "volume_asc":
      return copy.sort((a, b) => a.volume - b.volume);
    case "end_soon":
      return copy.sort((a, b) => timeValue(a.expiresAt) - timeValue(b.expiresAt));
    case "end_late":
      return copy.sort((a, b) => timeValue(b.expiresAt) - timeValue(a.expiresAt));
    case "yes_desc":
      return copy.sort((a, b) => b.yesPrice - a.yesPrice);
    case "yes_asc":
      return copy.sort((a, b) => a.yesPrice - b.yesPrice);
    case "volume_desc":
    default:
      return copy.sort((a, b) => b.volume - a.volume);
  }
}

export function inferCategoryFromText(input: string): MarketCategory {
  const text = input.toLowerCase();

  if (/(election|president|senate|congress|governor|vote|campaign|poll)/.test(text)) {
    return "Politics";
  }
  if (/(fed|fomc|inflation|cpi|gdp|recession|tariff|jobs|unemployment|rate)/.test(text)) {
    return "Economics";
  }
  if (/\b(bitcoin|btc|ethereum|eth|crypto|solana|token|defi|blockchain)\b/.test(text)) {
    return "Crypto";
  }
  if (/(nba|nfl|mlb|nhl|finals|playoff|championship|match|team|world cup)/.test(text)) {
    return "Sports";
  }
  if (/(climate|temperature|hurricane|wildfire|emission|carbon|renewable|warming)/.test(text)) {
    return "Climate";
  }
  if (/\b(ai|agi|openai|anthropic|google|meta|apple|tesla|chip|semiconductor|software)\b/.test(text)) {
    return "Tech";
  }
  if (/(war|ukraine|russia|china|taiwan|nato|israel|iran|sanction|ceasefire)/.test(text)) {
    return "Geopolitics";
  }

  return "Politics";
}
