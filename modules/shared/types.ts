export type ConfidenceState = "eligible" | "candidate" | "hidden";

export type UiState = "loading" | "empty" | "error" | "success" | "partial";

export type StateCopy = {
  what: string;
  why: string;
  next: string;
};

export type ModuleState<T> = {
  status: UiState;
  copy: StateCopy;
  data: T | null;
};

export type ApiErrorCode = "INVALID_QUERY" | "INTERNAL_ERROR";

export type ApiErrorShape = {
  code: ApiErrorCode;
  message: string;
  retryHint: string;
};

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiFailure = {
  ok: false;
  error: ApiErrorShape;
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type ComparatorStatus = "success" | "candidate" | "low_confidence" | "error";

export type ComparatorResult = {
  marketId: string;
  venue: "Kalshi" | "Polymarket" | null;
  confidenceScore: number;
  confidenceState: ConfidenceState;
  status: ComparatorStatus;
  rationale: string;
  error: ApiErrorShape | null;
};

export type RecommendationGateReason =
  | "STALE_DATA"
  | "INGEST_FAILED"
  | "SCORING_FAILED";

export type RecommendationGateResult = {
  allow: boolean;
  reason: RecommendationGateReason | null;
};

export type PositionContext = {
  positionId: string;
  avgEntry: number;
  maxPayoutAfterFees: number;
  maxLoss: number;
  hoursHeld: number;
  asOfIso: string;
};

export type CategoryWinRate = {
  category: string;
  winRate: number;
  sampleSize: number;
};

export type RoiPoint = {
  timestamp: string;
  roi: number;
  interpolated?: boolean;
};

export type EdgeViewMode = "success" | "loading" | "empty" | "error" | "partial";

export type EdgePayload = {
  gate: RecommendationGateResult;
  degradedMessage: string | null;
  recommendationVisible: boolean;
  context: ModuleState<PositionContext>;
  winRate: ModuleState<CategoryWinRate[]>;
  roi: ModuleState<RoiPoint[]>;
  comparator: ModuleState<ComparatorResult>;
};
