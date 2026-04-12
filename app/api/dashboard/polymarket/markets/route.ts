import { fetchPolymarketMarkets } from "@/modules/ingestion/polymarket";
import { apiError, apiOk } from "@/modules/shared/http";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limitRaw = url.searchParams.get("limit") ?? "20";
  const offsetRaw = url.searchParams.get("offset") ?? "0";

  const limit = Number(limitRaw);
  const offset = Number(offsetRaw);

  if (!Number.isFinite(limit) || !Number.isFinite(offset) || limit <= 0 || offset < 0) {
    return apiError(
      "INVALID_QUERY",
      "limit must be > 0 and offset must be >= 0",
      "Use numeric limit/offset query values and retry.",
      400
    );
  }

  try {
    const markets = await fetchPolymarketMarkets({ limit, offset });
    return apiOk({
      source: "polymarket",
      limit,
      offset,
      markets
    });
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Failed to fetch Polymarket markets.",
      "Retry in a few seconds; if it persists, check upstream Gamma API status.",
      502
    );
  }
}
