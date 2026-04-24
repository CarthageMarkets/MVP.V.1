import {
  getLivePolymarketEdgeMarkets,
  getPolymarketCategoryByConditionIds,
} from "@/modules/edge/live-polymarket";
import {
  getCategories,
  type Market,
  type MarketCategory,
} from "@/modules/edge/markets";
import { getRecommendationProfile } from "@/modules/edge/recommendation-profile-store";
import {
  getPolymarketPublicProfile,
  getPolymarketUserPositions,
  getPolymarketUserTrades,
  type PolymarketDataPosition,
  type PolymarketDataTrade,
} from "@/modules/ingestion/polymarket";
import type {
  Horizon,
  RecommendationCategorySource,
  RecommendationMarket,
  RecommendationResponse,
  RecommendationWindow,
  RiskLevel,
} from "@/modules/shared/types";

type CategoryPnl = {
  bestCategory: MarketCategory;
  bestCategoryPnl: number;
  byCategory: Map<MarketCategory, number>;
};

type ProfileLike = {
  preferredCategories: MarketCategory[];
  riskLevel: RiskLevel;
  horizon: Horizon;
};

type PositionState = {
  units: number;
  costBasis: number;
  realizedPnl: number;
};

type TradeSelectionBasis = "three_months" | "last_10_trades";

const RECOMMENDATION_CATEGORIES: MarketCategory[] = getCategories();
const RECOMMENDATION_CATEGORY_SET = new Set<MarketCategory>(RECOMMENDATION_CATEGORIES);

function isMarketCategory(value: string | null | undefined): value is MarketCategory {
  if (!value) return false;
  return RECOMMENDATION_CATEGORY_SET.has(value as MarketCategory);
}

function normalizeWalletAddress(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (/^0x[a-f0-9]{40}$/.test(trimmed)) return trimmed;
  if (/^[a-f0-9]{40}$/.test(trimmed)) return `0x${trimmed}`;
  return null;
}

function normalizeOutcome(value: string | null | undefined): "yes" | "no" {
  const lowered = String(value ?? "").toLowerCase();
  return lowered.includes("no") ? "no" : "yes";
}

function conditionKey(conditionId: string, outcome: string | null | undefined): string {
  return `${conditionId.toLowerCase()}::${normalizeOutcome(outcome)}`;
}

function selectTradesForRecommendation(
  trades: PolymarketDataTrade[],
  nowMs = Date.now()
): { trades: PolymarketDataTrade[]; basis: TradeSelectionBasis } {
  const sortedDesc = [...trades]
    .filter((trade) => Number.isFinite(Number(trade.timestamp)) && Number(trade.timestamp) > 0)
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp));

  const threeMonthFloorMs = nowMs - 90 * 24 * 60 * 60 * 1000;
  const threeMonthTrades = sortedDesc.filter(
    (trade) => Number(trade.timestamp) * 1000 >= threeMonthFloorMs
  );

  if (threeMonthTrades.length >= 10) {
    return { trades: threeMonthTrades, basis: "three_months" };
  }

  return { trades: sortedDesc.slice(0, 10), basis: "last_10_trades" };
}

function scoreLiquidity(volume: number, maxVolume: number): number {
  if (!Number.isFinite(volume) || volume <= 0 || maxVolume <= 0) return 0.1;
  const normalized = Math.log10(volume + 1) / Math.log10(maxVolume + 1);
  return Math.max(0, Math.min(1, normalized));
}

function scoreHorizonFit(expiresAt: string, horizon: Horizon): number {
  const now = Date.now();
  const target = new Date(expiresAt).getTime();
  if (!Number.isFinite(target)) return 0.5;

  const daysOut = (target - now) / (24 * 60 * 60 * 1000);

  if (horizon === "short") {
    if (daysOut <= 30) return 1;
    if (daysOut <= 90) return 0.65;
    return 0.3;
  }

  if (horizon === "medium") {
    if (daysOut >= 21 && daysOut <= 120) return 1;
    if (daysOut >= 7 && daysOut <= 180) return 0.72;
    return 0.42;
  }

  if (daysOut >= 90) return 1;
  if (daysOut >= 45) return 0.7;
  return 0.35;
}

function scoreRiskFit(yesPrice: number, riskLevel: RiskLevel): number {
  const distanceFromCoinflip = Math.abs(yesPrice - 0.5);

  if (riskLevel === "low") {
    return 1 - Math.min(1, distanceFromCoinflip / 0.5);
  }

  if (riskLevel === "medium") {
    const center = 0.2;
    return 1 - Math.min(1, Math.abs(distanceFromCoinflip - center) / 0.3);
  }

  return Math.min(1, distanceFromCoinflip / 0.5);
}

function scoreCategoryFit(
  marketCategory: MarketCategory,
  focusCategory: MarketCategory,
  profile: ProfileLike
): number {
  if (marketCategory === focusCategory) {
    return 1;
  }

  if (profile.preferredCategories.includes(marketCategory)) {
    return 0.82;
  }

  return 0.4;
}

function buildRationale(args: {
  market: Market;
  focusCategory: MarketCategory;
  categoryFitScore: number;
  liquidityScore: number;
  horizonScore: number;
  riskScore: number;
}): string[] {
  const reasons: string[] = [];

  if (args.market.category === args.focusCategory) {
    reasons.push(`Aligned with selected focus category (${args.focusCategory}).`);
  } else if (args.categoryFitScore >= 0.8) {
    reasons.push("Aligned with your selected category preferences.");
  }

  if (args.liquidityScore >= 0.75) {
    reasons.push("Strong liquidity supports cleaner entries and exits.");
  }

  if (args.horizonScore >= 0.75) {
    reasons.push("Expiration timing matches your chosen horizon.");
  }

  if (args.riskScore >= 0.75) {
    reasons.push("Price structure matches your selected risk profile.");
  }

  if (reasons.length === 0) {
    reasons.push("Balanced fit across category, liquidity, and risk constraints.");
  }

  return reasons;
}

function rankMarkets(
  markets: Market[],
  focusCategory: MarketCategory,
  profile: ProfileLike,
  limit: number
): RecommendationMarket[] {
  if (markets.length === 0) {
    return [];
  }

  const maxVolume = Math.max(...markets.map((market) => market.volume));

  const scored = markets.map((market) => {
    const categoryFitScore = scoreCategoryFit(market.category, focusCategory, profile);
    const liquidityScore = scoreLiquidity(market.volume, maxVolume);
    const horizonScore = scoreHorizonFit(market.expiresAt, profile.horizon);
    const riskScore = scoreRiskFit(market.yesPrice, profile.riskLevel);

    const totalScore =
      categoryFitScore * 0.4 +
      liquidityScore * 0.25 +
      horizonScore * 0.2 +
      riskScore * 0.15;

    return {
      marketId: market.id,
      title: market.title,
      category: market.category,
      yesPrice: market.yesPrice,
      volume: market.volume,
      score: Number(totalScore.toFixed(4)),
      rationale: buildRationale({
        market,
        focusCategory,
        categoryFitScore,
        liquidityScore,
        horizonScore,
        riskScore,
      }),
    } satisfies RecommendationMarket;
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

function computeTradeCategoryPnl(
  trades: PolymarketDataTrade[],
  positions: PolymarketDataPosition[],
  knownCategoriesByCondition: ReadonlyMap<string, MarketCategory> = new Map<string, MarketCategory>(),
): CategoryPnl | null {
  const categoryByCondition = new Map<string, MarketCategory>();
  const markPriceByConditionOutcome = new Map<string, number>();

  for (const [conditionId, category] of knownCategoriesByCondition.entries()) {
    categoryByCondition.set(conditionId.toLowerCase(), category);
  }

  for (const position of positions) {
    const conditionId = String(position.conditionId ?? "").toLowerCase();
    if (!conditionId) continue;

    const markPrice = Number(position.curPrice);
    if (Number.isFinite(markPrice) && markPrice >= 0) {
      markPriceByConditionOutcome.set(
        conditionKey(conditionId, position.outcome),
        markPrice
      );
    }
  }

  const sortedTrades = [...trades].sort(
    (a, b) => Number(a.timestamp) - Number(b.timestamp)
  );

  if (sortedTrades.length === 0) {
    return null;
  }

  const positionMap = new Map<string, PositionState>();

  for (const trade of sortedTrades) {
    const conditionId = String(trade.conditionId ?? "").toLowerCase();
    if (!conditionId) continue;

    const key = conditionKey(conditionId, trade.outcome);
    const current = positionMap.get(key) ?? { units: 0, costBasis: 0, realizedPnl: 0 };

    const size = Math.abs(Number(trade.size) || 0);
    const price = Number(trade.price) || 0;

    if (size <= 0 || price <= 0) {
      continue;
    }

    if (trade.side === "BUY") {
      current.units += size;
      current.costBasis += size * price;
    } else {
      const closeSize = Math.min(size, Math.max(current.units, 0));
      if (closeSize > 0) {
        const avgCost = current.units > 0 ? current.costBasis / current.units : price;
        current.realizedPnl += closeSize * (price - avgCost);
        current.units -= closeSize;
        current.costBasis -= closeSize * avgCost;
      }

      const remainder = size - closeSize;
      if (remainder > 0) {
        current.units -= remainder;
        current.costBasis -= remainder * price;
      }
    }

    positionMap.set(key, current);
  }

  if (positionMap.size === 0) {
    return null;
  }

  const categoryPnl = new Map<MarketCategory, number>();

  for (const [key, state] of positionMap.entries()) {
    const [conditionId] = key.split("::");
    const category = categoryByCondition.get(conditionId);
    if (!category) {
      continue;
    }

    const fallbackMark = state.units > 0 ? state.costBasis / state.units : 0;
    const markPrice = markPriceByConditionOutcome.get(key) ?? fallbackMark;
    const unrealized = state.units * markPrice - state.costBasis;
    const totalPnl = state.realizedPnl + unrealized;

    categoryPnl.set(category, (categoryPnl.get(category) ?? 0) + totalPnl);
  }

  if (categoryPnl.size === 0) {
    return null;
  }

  let bestCategory: MarketCategory | null = null;
  let bestCategoryPnl = Number.NEGATIVE_INFINITY;

  for (const [category, pnl] of categoryPnl.entries()) {
    if (pnl > bestCategoryPnl) {
      bestCategory = category;
      bestCategoryPnl = pnl;
    }
  }

  if (!bestCategory) {
    return null;
  }

  return {
    bestCategory,
    bestCategoryPnl,
    byCategory: categoryPnl,
  };
}

async function resolveLiveMarkets(): Promise<Market[]> {
  const live = await getLivePolymarketEdgeMarkets({
    limit: 120,
    sort: "volume_desc",
  });

  return live.filter((item) => item.exchange === "polymarket");
}

async function resolveProfileWalletAddress(walletAddress: string): Promise<string> {
  const profile = await getPolymarketPublicProfile(walletAddress);
  const proxyWallet = normalizeWalletAddress(profile?.proxyWallet ?? "");
  return proxyWallet ?? walletAddress;
}

async function fetchUserTrades(walletAddress: string): Promise<PolymarketDataTrade[]> {
  const pageSize = 500;
  const maxRecords = 3000;
  const all: PolymarketDataTrade[] = [];

  for (let offset = 0; offset < maxRecords; offset += pageSize) {
    const page = await getPolymarketUserTrades(walletAddress, {
      limit: pageSize,
      offset,
      takerOnly: false,
    });

    if (!Array.isArray(page) || page.length === 0) {
      break;
    }

    all.push(...page);

    if (page.length < pageSize) {
      break;
    }
  }

  return all;
}

function validateProfile(profile: {
  preferredCategories: string[];
  riskLevel: RiskLevel;
  horizon: Horizon;
} | null): ProfileLike | null {
  if (!profile) return null;

  const preferredCategories = Array.from(
    new Set((profile.preferredCategories ?? []).filter((item) => isMarketCategory(item)))
  ).slice(0, 2) as MarketCategory[];

  if (preferredCategories.length === 0) {
    return null;
  }

  return {
    preferredCategories,
    riskLevel: profile.riskLevel,
    horizon: profile.horizon,
  };
}

function joinMessageParts(parts: Array<string | null>): string | null {
  const filtered = parts.map((item) => (item ?? "").trim()).filter(Boolean);
  if (filtered.length === 0) return null;
  return filtered.join(" ");
}

function defaultProfileForCategory(category: MarketCategory): ProfileLike {
  return {
    preferredCategories: [category],
    riskLevel: "medium",
    horizon: "medium",
  };
}

function categorySourceCopy(source: RecommendationCategorySource): string {
  if (source === "user") return "Selected";
  if (source === "history") return "From your history";
  if (source === "onboarding") return "From onboarding";
  return "Auto";
}

export function parseRecommendationCategory(value: string | null): MarketCategory | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isMarketCategory(trimmed) ? trimmed : null;
}

export function getRecommendationCategories(): MarketCategory[] {
  return [...RECOMMENDATION_CATEGORIES];
}

export async function buildRecommendationResponse(
  walletAddress: string,
  window: RecommendationWindow,
  selectedCategory: MarketCategory | null = null,
): Promise<RecommendationResponse> {
  const normalizedWallet = normalizeWalletAddress(walletAddress);
  const selectedSource: RecommendationCategorySource = selectedCategory ? "user" : "none";

  if (!normalizedWallet) {
    return {
      window,
      profileSource: "fallback",
      bestCategory: null,
      categoryPnl: null,
      appliedCategory: selectedCategory,
      categorySource: selectedSource,
      appliedCategoryPnl: null,
      appliedCategoryHasHistory: false,
      recommendations: [],
      needsOnboarding: false,
      connectionRequired: true,
      message: "Provide a valid walletAddress to pull your Polymarket account data.",
    };
  }

  let profileWallet = normalizedWallet;
  let markets: Market[] = [];
  let trades: PolymarketDataTrade[] = [];
  let positions: PolymarketDataPosition[] = [];

  try {
    profileWallet = await resolveProfileWalletAddress(normalizedWallet);
    [markets, trades, positions] = await Promise.all([
      resolveLiveMarkets(),
      fetchUserTrades(profileWallet),
      getPolymarketUserPositions(profileWallet, { limit: 500 }),
    ]);
  } catch {
    return {
      window,
      profileSource: "fallback",
      bestCategory: null,
      categoryPnl: null,
      appliedCategory: selectedCategory,
      categorySource: selectedSource,
      appliedCategoryPnl: null,
      appliedCategoryHasHistory: false,
      recommendations: [],
      needsOnboarding: false,
      connectionRequired: true,
      message: "Unable to fetch wallet data from Polymarket right now. Retry shortly.",
    };
  }

  const proxyWalletMessage =
    profileWallet !== normalizedWallet
      ? `Using linked proxy wallet ${profileWallet} for ${normalizedWallet}.`
      : null;

  if (markets.length === 0) {
    return {
      window,
      profileSource: "fallback",
      bestCategory: null,
      categoryPnl: null,
      appliedCategory: selectedCategory,
      categorySource: selectedSource,
      appliedCategoryPnl: null,
      appliedCategoryHasHistory: false,
      recommendations: [],
      needsOnboarding: false,
      connectionRequired: false,
      message: "No live Polymarket markets available right now.",
    };
  }

  const selectedTrades = selectTradesForRecommendation(trades);
  let knownCategoriesByCondition: ReadonlyMap<string, MarketCategory> = new Map<string, MarketCategory>();
  try {
    const conditionIds = Array.from(
      new Set(
        selectedTrades.trades
          .map((trade) => String(trade.conditionId ?? "").toLowerCase())
          .filter(Boolean)
      )
    );
    knownCategoriesByCondition = await getPolymarketCategoryByConditionIds(conditionIds);
  } catch {
    knownCategoriesByCondition = new Map<string, MarketCategory>();
  }

  const history = computeTradeCategoryPnl(
    selectedTrades.trades,
    positions,
    knownCategoriesByCondition
  );
  const stored = validateProfile(await getRecommendationProfile(normalizedWallet));

  const profileSource = history ? "history" : stored ? "onboarding" : "fallback";

  const historyCategory = history?.bestCategory ?? null;
  const onboardingCategory = stored?.preferredCategories[0] ?? null;

  let appliedCategory: MarketCategory | null = selectedCategory;
  let categorySource: RecommendationCategorySource = selectedCategory ? "user" : "none";

  if (!appliedCategory && historyCategory) {
    appliedCategory = historyCategory;
    categorySource = "history";
  }

  if (!appliedCategory && onboardingCategory) {
    appliedCategory = onboardingCategory;
    categorySource = "onboarding";
  }

  if (!appliedCategory) {
    return {
      window,
      profileSource,
      bestCategory: historyCategory ?? onboardingCategory,
      categoryPnl: history ? Number(history.bestCategoryPnl.toFixed(2)) : null,
      appliedCategory: null,
      categorySource,
      appliedCategoryPnl: null,
      appliedCategoryHasHistory: false,
      recommendations: [],
      needsOnboarding: true,
      connectionRequired: false,
      message: proxyWalletMessage
        ? `${proxyWalletMessage} No trade history found for this wallet yet. Complete onboarding to get recommendations.`
        : "No trade history found for this wallet yet. Complete onboarding to get recommendations.",
    };
  }

  const scoringProfile = stored ?? defaultProfileForCategory(appliedCategory);
  const appliedCategoryPnlRaw = history?.byCategory.get(appliedCategory);
  const appliedCategoryHasHistory = typeof appliedCategoryPnlRaw === "number";
  const appliedCategoryPnl = appliedCategoryHasHistory
    ? Number(appliedCategoryPnlRaw.toFixed(2))
    : null;
  const recommendations = rankMarkets(
    markets.filter((item) => item.category === appliedCategory),
    appliedCategory,
    scoringProfile,
    5
  );

  const tradeBasisMessage = history
    ? selectedTrades.basis === "three_months"
      ? "Recommendations are based on your last 3 months of trades."
      : "Recommendations are based on your latest 10 trades."
    : null;

  const emptyCategoryMessage = recommendations.length === 0
    ? `No open Polymarket markets found in ${appliedCategory} right now.`
    : null;

  return {
    window,
    profileSource,
    bestCategory: historyCategory ?? onboardingCategory,
    categoryPnl: history ? Number(history.bestCategoryPnl.toFixed(2)) : null,
    appliedCategory,
    categorySource,
    appliedCategoryPnl,
    appliedCategoryHasHistory,
    recommendations,
    needsOnboarding: false,
    connectionRequired: false,
    message: joinMessageParts([
      proxyWalletMessage,
      `Category: ${appliedCategory} (${categorySourceCopy(categorySource)}).`,
      tradeBasisMessage,
      !history && profileSource === "onboarding"
        ? "No trade history found yet. Using your onboarding profile."
        : null,
      emptyCategoryMessage,
    ]),
  };
}

export function parseRecommendationWindow(value: string | null): RecommendationWindow | null {
  if (value === "7d" || value === "30d" || value === "all") {
    return value;
  }
  return null;
}

export const __internal = {
  computeTradeCategoryPnl,
  rankMarkets,
  selectTradesForRecommendation,
};
