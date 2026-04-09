import { getRoiCurve } from "@/modules/edge/service";
import { apiOk, apiError } from "@/modules/shared/http";

export async function GET() {
  try {
    return apiOk(getRoiCurve());
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to load ROI curve.",
      "Retry after the next scoring refresh.",
      500
    );
  }
}
