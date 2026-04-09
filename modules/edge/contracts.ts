export type ComparatorQuery = {
  marketId: string;
  score: number;
  forceError: boolean;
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
