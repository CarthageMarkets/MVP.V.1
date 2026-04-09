import { cookies } from "next/headers";
import type { KalshiCredentials } from "./kalshi";
import type { PolymarketCredentials } from "./polymarket";

const KALSHI_COOKIE = "cm_kalshi_creds";
const POLY_COOKIE = "cm_poly_creds";

export type ConnectionStatus = {
  kalshi: boolean;
  polymarket: boolean;
};

export async function getKalshiCreds(): Promise<KalshiCredentials | null> {
  const jar = await cookies();
  const raw = jar.get(KALSHI_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(atob(raw)) as KalshiCredentials;
  } catch {
    return null;
  }
}

export async function getPolymarketCreds(): Promise<PolymarketCredentials | null> {
  const jar = await cookies();
  const raw = jar.get(POLY_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(atob(raw)) as PolymarketCredentials;
  } catch {
    return null;
  }
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  const kalshi = (await getKalshiCreds()) !== null;
  const polymarket = (await getPolymarketCreds()) !== null;
  return { kalshi, polymarket };
}

export function encodeCredentials(data: unknown): string {
  return btoa(JSON.stringify(data));
}
