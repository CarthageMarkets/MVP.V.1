import type { PolymarketWalletDashboardPayload } from "@/modules/shared/types";

type SnapshotRow = {
  id: string;
  requested_wallet: string;
  resolved_wallet: string;
  window_start: string;
  window_end: string;
  snapshot: PolymarketWalletDashboardPayload;
  created_at: string;
};

type StoredSnapshot = {
  id: string;
  snapshot: PolymarketWalletDashboardPayload;
  createdAt: string;
};

const memorySnapshots = new Map<string, StoredSnapshot>();
const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeSupabaseUrl(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return {
    url: normalizeSupabaseUrl(url),
    serviceKey,
  };
}

function supabaseHeaders(serviceKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
}

function isExpired(createdAt: string, nowMs = Date.now()): boolean {
  const createdMs = new Date(createdAt).getTime();
  return !Number.isFinite(createdMs) || nowMs - createdMs > SNAPSHOT_TTL_MS;
}

export async function storeWalletSnapshot(
  snapshot: PolymarketWalletDashboardPayload
): Promise<string> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const config = getSupabaseConfig();

  const snapshotWithId: PolymarketWalletDashboardPayload = {
    ...snapshot,
    snapshotId: id,
  };

  if (!config) {
    memorySnapshots.set(id, {
      id,
      snapshot: snapshotWithId,
      createdAt,
    });
    return id;
  }

  const response = await fetch(`${config.url}/rest/v1/wallet_analysis_snapshots`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(config.serviceKey),
      Prefer: "return=minimal",
    },
    body: JSON.stringify([
      {
        id,
        requested_wallet: snapshot.requestedWallet,
        resolved_wallet: snapshot.resolvedWallet,
        window_start: snapshot.analytics30d.windowStart,
        window_end: snapshot.analytics30d.windowEnd,
        snapshot: snapshotWithId,
      },
    ]),
  });

  if (!response.ok) {
    throw new Error(`Supabase wallet snapshot insert failed: ${response.status}`);
  }

  return id;
}

export async function getWalletSnapshot(
  snapshotId: string
): Promise<PolymarketWalletDashboardPayload | null> {
  const config = getSupabaseConfig();

  if (!config) {
    const stored = memorySnapshots.get(snapshotId);
    if (!stored || isExpired(stored.createdAt)) {
      return null;
    }
    return stored.snapshot;
  }

  const url = `${config.url}/rest/v1/wallet_analysis_snapshots`;
  const query = new URLSearchParams({
    id: `eq.${snapshotId}`,
    select: "id,requested_wallet,resolved_wallet,window_start,window_end,snapshot,created_at",
    limit: "1",
  });

  const response = await fetch(`${url}?${query.toString()}`, {
    headers: supabaseHeaders(config.serviceKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Supabase wallet snapshot read failed: ${response.status}`);
  }

  const rows = (await response.json()) as SnapshotRow[];
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || isExpired(row.created_at)) {
    return null;
  }

  return row.snapshot;
}

export const __internal = {
  isExpired,
  memorySnapshots,
};
