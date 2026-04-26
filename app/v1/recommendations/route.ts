import { buildPolymarketWalletDashboard } from "@/modules/dashboard/polymarket-wallet";
import { normalizeWalletAddress } from "@/modules/edge/contracts";
import { apiError, apiOk } from "@/modules/shared/http";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const walletAddress = normalizeWalletAddress(url.searchParams.get("walletAddress") ?? "");

  if (!walletAddress) {
    return apiError(
      "INVALID_QUERY",
      "walletAddress is required in 0x... format.",
      "Pass a valid walletAddress query parameter and retry.",
      400
    );
  }

  try {
    const payload = await buildPolymarketWalletDashboard(walletAddress);
    return apiOk({
      walletAddress: payload.requestedWallet,
      resolvedWallet: payload.resolvedWallet,
      windowStart: payload.analytics30d.windowStart,
      windowEnd: payload.analytics30d.windowEnd,
      bestCategory: payload.analytics30d.bestCategory,
      categoryPerformance: payload.categoryPerformance,
      recommendations: payload.recommendedMarkets,
      snapshotId: payload.snapshotId,
    });
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to load wallet recommendations.",
      "Retry shortly; if it persists, check Polymarket API status.",
      502
    );
  }
}
