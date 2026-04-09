import { getComparator } from "@/modules/edge/service";
import { parseComparatorQuery } from "@/modules/edge/contracts";
import { apiOk, apiError } from "@/modules/shared/http";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = parseComparatorQuery(url);

    if (!query) {
      return apiError(
        "INVALID_QUERY",
        "Query parameter 'score' must be a number between 0 and 1.",
        "Set score within [0,1] and retry.",
        400
      );
    }

    return apiOk(getComparator(query.marketId, query.score, { forceError: query.forceError }));
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Comparator endpoint failed.",
      "Retry after the next ingest cycle.",
      500
    );
  }
}
