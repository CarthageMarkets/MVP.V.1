const KALSHI_BASE = "https://api.elections.kalshi.com/trade-api/v2";

export type KalshiCredentials = {
  apiKey: string;
  // Private key for RSA signature — in production, store securely
  privateKey: string;
};

export type KalshiMarket = {
  ticker: string;
  title: string;
  event_ticker: string;
  category: string;
  status: string;
  yes_ask: number;
  no_ask: number;
  yes_bid: number;
  no_bid: number;
  volume: number;
  open_interest: number;
  close_time: string;
};

export type KalshiPosition = {
  ticker: string;
  market_ticker: string;
  side: "yes" | "no";
  quantity: number;
  average_price: number;
  market_value: number;
};

export type KalshiBalance = {
  balance: number; // cents
  portfolio_value: number; // cents
};

export type KalshiFill = {
  trade_id: string;
  ticker: string;
  side: "yes" | "no";
  count: number;
  price: number;
  created_time: string;
};

function createSignature(
  timestamp: string,
  method: string,
  path: string,
  _privateKey: string
): string {
  // In production: use crypto.sign() with RSA-SHA256
  // For now, return a placeholder that will be replaced with real signing
  return `kalshi-sig-${timestamp}-${method}-${path}`;
}

function authHeaders(creds: KalshiCredentials, method: string, path: string): Record<string, string> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createSignature(timestamp, method, path, creds.privateKey);

  return {
    "Content-Type": "application/json",
    "kalshi-access-key": creds.apiKey,
    "kalshi-access-signature": signature,
    "kalshi-access-timestamp": timestamp,
  };
}

async function kalshiFetch<T>(
  path: string,
  creds: KalshiCredentials,
  method = "GET"
): Promise<T> {
  const url = `${KALSHI_BASE}${path}`;
  const headers = authHeaders(creds, method, path);

  const res = await fetch(url, { method, headers, next: { revalidate: 60 } });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Kalshi API ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

// --- Public API ---

export async function getKalshiMarkets(
  creds: KalshiCredentials,
  options: { limit?: number; status?: string; cursor?: string } = {}
): Promise<{ markets: KalshiMarket[]; cursor: string | null }> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", options.limit.toString());
  if (options.status) params.set("status", options.status);
  if (options.cursor) params.set("cursor", options.cursor);

  const query = params.toString();
  const path = `/markets${query ? `?${query}` : ""}`;

  const data = await kalshiFetch<{ markets: KalshiMarket[]; cursor: string | null }>(path, creds);
  return data;
}

export async function getKalshiMarket(
  creds: KalshiCredentials,
  ticker: string
): Promise<KalshiMarket> {
  const data = await kalshiFetch<{ market: KalshiMarket }>(`/markets/${ticker}`, creds);
  return data.market;
}

export async function getKalshiPositions(
  creds: KalshiCredentials
): Promise<KalshiPosition[]> {
  const data = await kalshiFetch<{ market_positions: KalshiPosition[] }>(
    "/portfolio/positions",
    creds
  );
  return data.market_positions;
}

export async function getKalshiBalance(
  creds: KalshiCredentials
): Promise<KalshiBalance> {
  return kalshiFetch<KalshiBalance>("/portfolio/balance", creds);
}

export async function getKalshiFills(
  creds: KalshiCredentials,
  options: { limit?: number; cursor?: string } = {}
): Promise<{ fills: KalshiFill[]; cursor: string | null }> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", options.limit.toString());
  if (options.cursor) params.set("cursor", options.cursor);

  const query = params.toString();
  const path = `/portfolio/fills${query ? `?${query}` : ""}`;

  return kalshiFetch<{ fills: KalshiFill[]; cursor: string | null }>(path, creds);
}

export async function testKalshiConnection(creds: KalshiCredentials): Promise<boolean> {
  try {
    await getKalshiBalance(creds);
    return true;
  } catch {
    return false;
  }
}
