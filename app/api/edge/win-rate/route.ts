import { getWinRateByCategory } from "@/modules/edge/service";
import { apiOk, apiError } from "@/modules/shared/http";

export async function GET() {
  try {
    return apiOk(getWinRateByCategory());
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to load category win rates.",
      "Retry after the next scoring refresh.",
      500
    );
  }
}
