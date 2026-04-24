import {
  buildRecommendationResponse,
  getRecommendationCategories,
  parseRecommendationCategory,
  parseRecommendationWindow,
} from "@/modules/edge/recommendations";
import { parseEdgeWalletQuery } from "@/modules/edge/contracts";
import { apiError, apiOk } from "@/modules/shared/http";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const walletQuery = parseEdgeWalletQuery(url);
  const windowValue = parseRecommendationWindow(url.searchParams.get("window") ?? "30d");
  const categoryRaw = url.searchParams.get("category");
  const category = parseRecommendationCategory(categoryRaw);

  if (!walletQuery) {
    return apiError(
      "INVALID_QUERY",
      "walletAddress is required in 0x... format.",
      "Pass a valid walletAddress query parameter and retry.",
      400
    );
  }

  if (!windowValue) {
    return apiError(
      "INVALID_QUERY",
      "window must be one of: 7d, 30d, all.",
      "Use a valid window query parameter and retry.",
      400
    );
  }

  if (categoryRaw && categoryRaw.trim() !== "" && !category) {
    const allowed = getRecommendationCategories().join(", ");
    return apiError(
      "INVALID_QUERY",
      `category must be one of: ${allowed}.`,
      "Use a valid category query parameter or omit it for Auto mode.",
      400
    );
  }

  try {
    const response = await buildRecommendationResponse(walletQuery.walletAddress, windowValue, category);
    return apiOk(response);
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to load recommendation markets.",
      "Retry after the next refresh cycle.",
      500
    );
  }
}
