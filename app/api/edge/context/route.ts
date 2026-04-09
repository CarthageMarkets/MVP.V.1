import { getPositionContext } from "@/modules/edge/service";
import { parsePositionId } from "@/modules/edge/contracts";
import { apiOk, apiError } from "@/modules/shared/http";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const positionId = parsePositionId(url);
    return apiOk(getPositionContext(positionId));
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to load position context.",
      "Retry after the next sync cycle.",
      500
    );
  }
}
