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

export type RecommendationWindow = "7d" | "30d" | "all";

export type RiskLevel = "low" | "medium" | "high";

export type Horizon = "short" | "medium" | "long";

export type ProfileSource = "history" | "onboarding" | "fallback";
export type RecommendationCategorySource = "user" | "history" | "onboarding" | "none";

export type RecommendationProfile = {
  userId: string;
  preferredCategories: string[];
  riskLevel: RiskLevel;
  horizon: Horizon;
  updatedAt: string;
};

export type RecommendationMarket = {
  marketId: string;
  title: string;
  category: string;
  yesPrice: number;
  volume: number;
  score: number;
  rationale: string[];
};

export type RecommendationResponse = {
  window: RecommendationWindow;
  profileSource: ProfileSource;
  bestCategory: string | null;
  categoryPnl: number | null;
  appliedCategory: string | null;
  categorySource: RecommendationCategorySource;
  appliedCategoryPnl: number | null;
  appliedCategoryHasHistory: boolean;
  recommendations: RecommendationMarket[];
  needsOnboarding: boolean;
  connectionRequired: boolean;
  message: string | null;
};

export type AppView = "dashboard" | "edge";

export type PolymarketWalletProfile = {
  proxyWallet: string | null;
  name: string | null;
  pseudonym: string | null;
};

export type PolymarketWalletSummary = {
  openPositions: number;
  notionalValue: number;
  cashPnl: number;
  realizedPnl: number;
  totalPnl: number;
  recentTradeCount: number;
  lastUpdated: string | null;
};

export type PolymarketWalletPosition = {
  conditionId: string;
  title: string;
  outcome: string;
  category: string;
  size: number;
  currentPrice: number;
  notionalValue: number;
  cashPnl: number;
  realizedPnl: number;
  totalPnl: number;
  updatedAt: string | null;
};

export type PolymarketWalletTrade = {
  id: string;
  conditionId: string;
  title: string;
  category: string;
  side: "BUY" | "SELL";
  outcome: string;
  size: number;
  price: number;
  notionalValue: number;
  timestamp: string | null;
};

export type PolymarketWalletCategoryBreakdown = {
  category: string;
  positionCount: number;
  tradeCount: number;
  notionalValue: number;
  totalPnl: number;
};

export type PolymarketWalletActivityPoint = {
  date: string;
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  volume: number;
};

export type PolymarketWalletCategoryPerformance = {
  category: string;
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  volume: number;
  notionalValue: number;
  totalPnl: number;
};

export type PolymarketWalletAnalytics30d = {
  windowStart: string;
  windowEnd: string;
  tradeCount: number;
  buyCount: number;
  sellCount: number;
  volume: number;
  bestCategory: string | null;
  worstCategory: string | null;
  bestPosition: PolymarketWalletPosition | null;
  worstPosition: PolymarketWalletPosition | null;
  activity: PolymarketWalletActivityPoint[];
  themes: string[];
};

export type PolymarketWalletRecommendedMarket = {
  marketId: string;
  title: string;
  category: string;
  yesPrice: number;
  marketImpliedChance: number;
  volume: number;
  expiresAt: string;
  personalFit: number;
  rationale: string[];
  externalUrl?: string;
};

export type PolymarketWalletWrapped = {
  topCategory: string | null;
  biggestWinTitle: string | null;
  biggestDragTitle: string | null;
  tradingPersonality: string;
  nextMarketsToWatch: string[];
};

export type PolymarketWalletDashboardPayload = {
  source: "polymarket";
  requestedWallet: string;
  resolvedWallet: string;
  usedProxyWallet: boolean;
  profile: PolymarketWalletProfile;
  summary: PolymarketWalletSummary;
  positions: PolymarketWalletPosition[];
  recentTrades: PolymarketWalletTrade[];
  categoryBreakdown: PolymarketWalletCategoryBreakdown[];
  analytics30d: PolymarketWalletAnalytics30d;
  categoryPerformance: PolymarketWalletCategoryPerformance[];
  recommendedMarkets: PolymarketWalletRecommendedMarket[];
  wrapped: PolymarketWalletWrapped;
  snapshotId: string;
};
