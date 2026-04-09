import { classifyConfidence } from "@/modules/mapping/confidence";
import { evaluateRecommendationGate, type GateInput } from "@/modules/scoring/safetyGate";
import type {
  CategoryWinRate,
  ComparatorResult,
  EdgePayload,
  EdgeViewMode,
  ModuleState,
  PositionContext,
  RoiPoint
} from "@/modules/shared/types";

function stateCopy(
  status: EdgeViewMode,
  text: {
    loading: string;
    empty: string;
    error: string;
    success: string;
    partial: string;
  }
) {
  const commonWhy =
    status === "loading"
      ? "Data request is in progress."
      : status === "empty"
        ? "No historical data is available yet."
        : status === "error"
          ? "Data service returned an error."
          : status === "partial"
            ? "Only a safe subset is currently available."
            : "Fresh data passed validation checks.";

  const commonNext =
    status === "loading"
      ? "Wait for sync to finish."
      : status === "empty"
        ? "Place or import trades to populate this module."
        : status === "error"
          ? "Retry after sync; if this persists, inspect logs."
          : status === "partial"
            ? "Use caution labels and avoid directional bets."
            : "Use this as decision support, not financial advice.";

  return {
    what: text[status],
    why: commonWhy,
    next: commonNext
  };
}

function withState<T>(status: EdgeViewMode, data: T | null, copy: ModuleState<T>["copy"]): ModuleState<T> {
  return {
    status,
    data,
    copy
  };
}

export function getPositionContext(positionId: string): PositionContext {
  return {
    positionId,
    avgEntry: 0.43,
    maxPayoutAfterFees: 1820,
    maxLoss: 1000,
    hoursHeld: 61,
    asOfIso: "2026-04-09T12:00:00.000Z"
  };
}

export function getWinRateByCategory(): CategoryWinRate[] {
  return [
    { category: "US Politics", winRate: 0.64, sampleSize: 28 },
    { category: "Macro", winRate: 0.58, sampleSize: 19 },
    { category: "Crypto", winRate: 0.49, sampleSize: 12 },
    { category: "Geopolitics", winRate: 0.55, sampleSize: 4 }
  ];
}

export function getRoiCurve(): RoiPoint[] {
  return [
    { timestamp: "2026-03-01", roi: 0.02 },
    { timestamp: "2026-03-08", roi: 0.05 },
    { timestamp: "2026-03-15", roi: 0.04 },
    { timestamp: "2026-03-22", roi: 0.09 }
  ];
}

export function getComparator(
  marketId: string,
  confidenceScore: number,
  options: { forceError?: boolean } = {}
): ComparatorResult {
  if (options.forceError) {
    return {
      marketId,
      venue: null,
      confidenceScore,
      confidenceState: "hidden",
      status: "error",
      rationale: "Comparator unavailable. Falling back to single-venue analytics.",
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to evaluate cross-venue comparator.",
        retryHint: "Retry after the next ingest cycle."
      }
    };
  }

  const confidenceState = classifyConfidence(confidenceScore);

  if (confidenceState === "hidden") {
    return {
      marketId,
      venue: null,
      confidenceScore,
      confidenceState,
      status: "low_confidence",
      rationale: "Insufficient match confidence. Recommendation is intentionally hidden.",
      error: null
    };
  }

  const venue = confidenceScore > 0.85 ? "Kalshi" : "Polymarket";

  if (confidenceState === "candidate") {
    return {
      marketId,
      venue,
      confidenceScore,
      confidenceState,
      status: "candidate",
      rationale: "Candidate-only mapping. Treat as tentative and verify manually.",
      error: null
    };
  }

  return {
    marketId,
    venue,
    confidenceScore,
    confidenceState,
    status: "success",
    rationale: "Fee-adjusted expected value is stronger on the selected venue.",
    error: null
  };
}

function positionContextState(positionId: string, mode: EdgeViewMode): ModuleState<PositionContext> {
  const copy = stateCopy(mode, {
    loading: "Position context is loading.",
    empty: "No position selected.",
    error: "Context unavailable.",
    success: "Position context is ready.",
    partial: "Context is available with stale timestamp caution."
  });

  if (mode === "loading" || mode === "empty" || mode === "error") {
    return withState<PositionContext>(mode, null, copy);
  }

  return withState(mode, getPositionContext(positionId), copy);
}

function winRateState(mode: EdgeViewMode): ModuleState<CategoryWinRate[]> {
  const copy = stateCopy(mode, {
    loading: "Win-rate chart is loading.",
    empty: "No category history yet.",
    error: "Could not compute win-rate.",
    success: "Win-rate by category is ready.",
    partial: "Win-rate excludes low-sample categories."
  });

  if (mode === "loading" || mode === "empty" || mode === "error") {
    return withState<CategoryWinRate[]>(mode, null, copy);
  }

  const data = getWinRateByCategory();

  if (mode === "partial") {
    return withState(
      mode,
      data.filter((row) => row.sampleSize >= 10),
      copy
    );
  }

  return withState(mode, data, copy);
}

function roiState(mode: EdgeViewMode): ModuleState<RoiPoint[]> {
  const copy = stateCopy(mode, {
    loading: "ROI timeline is loading.",
    empty: "No ROI timeline yet.",
    error: "ROI data fetch failed.",
    success: "ROI curve is ready.",
    partial: "ROI curve has estimated intervals."
  });

  if (mode === "loading" || mode === "empty" || mode === "error") {
    return withState<RoiPoint[]>(mode, null, copy);
  }

  const points = getRoiCurve();
  if (mode === "partial") {
    return withState(
      mode,
      points.map((point, index) => {
        if (index === 2) {
          return {
            ...point,
            interpolated: true
          };
        }
        return point;
      }),
      copy
    );
  }

  return withState(mode, points, copy);
}

function comparatorState(
  marketId: string,
  confidenceScore: number,
  mode: EdgeViewMode,
  forceComparatorError: boolean
): ModuleState<ComparatorResult> {
  const copy = stateCopy(mode, {
    loading: "Comparing venues.",
    empty: "No equivalent market mapping.",
    error: "Comparator unavailable.",
    success: "Comparator recommendation is ready.",
    partial: "Comparator is in candidate-only mode."
  });

  if (mode === "loading" || mode === "empty") {
    return withState<ComparatorResult>(mode, null, copy);
  }

  if (mode === "error") {
    return withState(mode, getComparator(marketId, confidenceScore, { forceError: true }), copy);
  }

  if (mode === "partial") {
    return withState(mode, getComparator(marketId, 0.85), copy);
  }

  return withState(mode, getComparator(marketId, confidenceScore, { forceError: forceComparatorError }), copy);
}

export function getEdgePayload(
  positionId: string,
  marketId: string,
  gateInput: GateInput,
  options: {
    mode?: EdgeViewMode;
    comparatorScore?: number;
    forceComparatorError?: boolean;
  } = {}
): EdgePayload {
  const gate = evaluateRecommendationGate(gateInput);
  const mode = options.mode ?? "success";
  const comparatorScore = options.comparatorScore ?? 0.92;
  const forceComparatorError = options.forceComparatorError ?? false;

  const context = positionContextState(positionId, mode);
  const winRate = winRateState(mode);
  const roi = roiState(mode);
  const comparator = comparatorState(marketId, comparatorScore, mode, forceComparatorError);

  const recommendationVisible =
    gate.allow &&
    comparator.data !== null &&
    comparator.data.status === "success";

  return {
    gate,
    degradedMessage: gate.allow
      ? null
      : "Recommendation system temporarily unavailable. Analytics remain available while freshness recovers.",
    recommendationVisible,
    context,
    winRate,
    roi,
    comparator
  };
}
