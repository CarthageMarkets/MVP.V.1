import { cookies } from "next/headers";
import type { DomeConfig } from "./dome";

const DOME_COOKIE = "cm_dome_key";

export type ConnectionStatus = {
  dome: boolean;
  // Keep these for header display — Dome gives access to both
  kalshi: boolean;
  polymarket: boolean;
};

export async function getDomeConfig(): Promise<DomeConfig | null> {
  const jar = await cookies();
  const raw = jar.get(DOME_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(atob(raw)) as DomeConfig;
  } catch {
    return null;
  }
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  const dome = (await getDomeConfig()) !== null;
  return {
    dome,
    // When Dome is connected, both exchanges are accessible
    kalshi: dome,
    polymarket: dome,
  };
}

export function encodeCredentials(data: unknown): string {
  return btoa(JSON.stringify(data));
}
