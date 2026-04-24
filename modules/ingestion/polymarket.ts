const CLOB_BASE = "https://clob.polymarket.com";
const GAMMA_BASE = "https://gamma-api.polymarket.com";
const DATA_BASE = "https://data-api.polymarket.com";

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
  owner?: string;
  trader?: string;
  maker?: string;
  taker?: string;
  maker_address?: string;
  taker_address?: string;
};

export type PolymarketPublicProfile = {
  proxyWallet: string | null;
  name?: string | null;
  pseudonym?: string | null;
};

export type PolymarketDataTrade = {
  id?: string;
  proxyWallet: string;
  side: "BUY" | "SELL";
  conditionId: string;
  size: number;
  price: number;
  timestamp: number;
  title?: string;
  outcome?: string;
};

export type PolymarketDataPosition = {
  proxyWallet: string;
  conditionId: string;
  size: number;
  cashPnl: number;
  realizedPnl: number;
  curPrice: number;
  title?: string;
  outcome?: string;
  timestamp?: number;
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

async function gammaFetchMaybe<T>(path: string): Promise<T | null> {
  const url = `${GAMMA_BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    next: { revalidate: 60 },
  });

  if (res.status === 404) {
    return null;
  }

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

async function dataFetch<T>(path: string): Promise<T> {
  const url = `${DATA_BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Polymarket Data API ${res.status}: ${body}`);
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

export async function getPolymarketPublicProfile(
  address: string
): Promise<PolymarketPublicProfile | null> {
  const query = new URLSearchParams({ address });
  return gammaFetchMaybe<PolymarketPublicProfile>(`/public-profile?${query.toString()}`);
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

export async function getPolymarketUserTrades(
  user: string,
  options: { limit?: number; offset?: number; takerOnly?: boolean } = {}
): Promise<PolymarketDataTrade[]> {
  const params = new URLSearchParams();
  params.set("user", user);
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.offset !== undefined) params.set("offset", String(options.offset));
  if (options.takerOnly !== undefined) params.set("takerOnly", String(options.takerOnly));

  return dataFetch<PolymarketDataTrade[]>(`/trades?${params.toString()}`);
}

export async function getPolymarketUserPositions(
  user: string,
  options: { limit?: number; offset?: number } = {}
): Promise<PolymarketDataPosition[]> {
  const params = new URLSearchParams();
  params.set("user", user);
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.offset !== undefined) params.set("offset", String(options.offset));

  return dataFetch<PolymarketDataPosition[]>(`/positions?${params.toString()}`);
}

// --- Dashboard feed (Polymarket-only list for Screen 1) ---

export type PolymarketDashboardMarket = {
  id: string;
  slug: string;
  question: string;
  eventTitle: string;
  eventSlug: string;
  endDate: string | null;
  yesPrice: number | null;
  noPrice: number | null;
  volume24hr: number | null;
  volume: number | null;
  image: string | null;
  active: boolean;
  closed: boolean;
};

type GammaDashboardMarket = {
  id?: string | number;
  slug?: string;
  question?: string;
  endDate?: string;
  outcomes?: string | string[];
  outcomePrices?: string | string[];
  volume24hr?: number;
  volume?: number | string;
  image?: string;
  active?: boolean;
  closed?: boolean;
};

type GammaDashboardEvent = {
  title?: string;
  slug?: string;
  markets?: GammaDashboardMarket[];
};

function parseGammaStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item));
      }
      return [];
    } catch {
      return [];
    }
  }

  return [];
}

function parseGammaNumberArray(value: unknown): number[] {
  return parseGammaStringArray(value)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));
}

function outcomePrice(
  outcomes: string[],
  prices: number[],
  name: "Yes" | "No"
): number | null {
  const idx = outcomes.findIndex((item) => item.toLowerCase() === name.toLowerCase());
  if (idx < 0) return null;
  const price = prices[idx];
  return Number.isFinite(price) ? price : null;
}

function toDashboardMarket(
  event: GammaDashboardEvent,
  market: GammaDashboardMarket
): PolymarketDashboardMarket {
  const outcomes = parseGammaStringArray(market.outcomes);
  const prices = parseGammaNumberArray(market.outcomePrices);

  return {
    id: String(market.id ?? "unknown"),
    slug: market.slug ?? "",
    question: market.question ?? "Untitled market",
    eventTitle: event.title ?? "Untitled event",
    eventSlug: event.slug ?? "",
    endDate: market.endDate ?? null,
    yesPrice: outcomePrice(outcomes, prices, "Yes"),
    noPrice: outcomePrice(outcomes, prices, "No"),
    volume24hr: Number.isFinite(market.volume24hr) ? Number(market.volume24hr) : null,
    volume: Number.isFinite(Number(market.volume)) ? Number(market.volume) : null,
    image: market.image ?? null,
    active: Boolean(market.active),
    closed: Boolean(market.closed),
  };
}

export async function fetchPolymarketMarkets(
  options: { limit?: number; offset?: number } = {},
  fetchImpl: typeof fetch = fetch
): Promise<PolymarketDashboardMarket[]> {
  const limit = options.limit ?? 25;
  const offset = options.offset ?? 0;

  const url = new URL(`${GAMMA_BASE}/events`);
  url.searchParams.set("active", "true");
  url.searchParams.set("closed", "false");
  url.searchParams.set("order", "volume_24hr");
  url.searchParams.set("ascending", "false");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));

  const response = await fetchImpl(url, {
    headers: {
      Accept: "application/json",
    },
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`Polymarket fetch failed: ${response.status}`);
  }

  const events = (await response.json()) as GammaDashboardEvent[];
  if (!Array.isArray(events)) {
    throw new Error("Unexpected Polymarket response shape");
  }

  return events
    .flatMap((event) => (event.markets ?? []).map((market) => toDashboardMarket(event, market)))
    .filter((market) => market.active && !market.closed)
    .slice(0, limit);
}
