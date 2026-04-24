export type ComparatorQuery = {
  marketId: string;
  score: number;
  forceError: boolean;
};

export type EdgeWalletQuery = {
  walletAddress: string;
};

export function parsePositionId(url: URL): string {
  return url.searchParams.get("positionId") ?? "pos-001";
}

export function parseComparatorQuery(url: URL): ComparatorQuery | null {
  const marketId = url.searchParams.get("marketId") ?? "mkt-2026-us-election";
  const scoreRaw = url.searchParams.get("score") ?? "0.92";
  const forceError = url.searchParams.get("forceError") === "true";
  const score = Number(scoreRaw);

  if (!Number.isFinite(score) || score < 0 || score > 1) {
    return null;
  }

  return {
    marketId,
    score,
    forceError
  };
}

export function normalizeWalletAddress(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  if (/^0x[a-f0-9]{40}$/.test(trimmed)) return trimmed;
  if (/^[a-f0-9]{40}$/.test(trimmed)) return `0x${trimmed}`;
  return null;
}

export function parseEdgeWalletQuery(url: URL): EdgeWalletQuery | null {
  const raw =
    (url.searchParams.get("walletAddress") ??
      url.searchParams.get("userId") ??
      "").trim();
  const normalized = normalizeWalletAddress(raw);

  if (!normalized) {
    return null;
  }

  return { walletAddress: normalized };
}
