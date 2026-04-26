import { inferCategoryFromText } from "@/modules/edge/markets";
import { normalizeWalletAddress } from "@/modules/edge/contracts";
import { getLivePolymarketEdgeMarkets } from "@/modules/edge/live-polymarket";
import { storeWalletSnapshot } from "@/modules/dashboard/wallet-snapshot-store";
import {
  getPolymarketPublicProfile,
  getPolymarketUserPositions,
  getPolymarketUserTrades,
  type PolymarketDataPosition,
  type PolymarketDataTrade,
} from "@/modules/ingestion/polymarket";
import type {
  PolymarketWalletCategoryBreakdown,
  PolymarketWalletActivityPoint,
  PolymarketWalletAnalytics30d,
  PolymarketWalletCategoryPerformance,
  PolymarketWalletDashboardPayload,
  PolymarketWalletRecommendedMarket,
  PolymarketWalletPosition,
  PolymarketWalletProfile,
  PolymarketWalletWrapped,
  PolymarketWalletSummary,
  PolymarketWalletTrade,
} from "@/modules/shared/types";

const POSITIONS_LIMIT = 100;
const RECENT_TRADES_PAGE_SIZE = 500;
const RECENT_TRADES_MAX_RECORDS = 3000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function finiteNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isoFromSeconds(value: number | null | undefined): string | null {
  if (!Number.isFinite(value) || Number(value) <= 0) return null;
  return new Date(Number(value) * 1000).toISOString();
}

function normalizeProfile(profile: {
  proxyWallet: string | null;
  name?: string | null;
  pseudonym?: string | null;
} | null): PolymarketWalletProfile {
  return {
    proxyWallet: normalizeWalletAddress(profile?.proxyWallet ?? "") ?? null,
    name: profile?.name ?? null,
    pseudonym: profile?.pseudonym ?? null,
  };
}

function positionTitle(position: PolymarketDataPosition): string {
  const title = position.title?.trim();
  if (title) return title;
  return `Condition ${position.conditionId}`;
}

function tradeTitle(trade: PolymarketDataTrade): string {
  const title = trade.title?.trim();
  if (title) return title;
  return `Condition ${trade.conditionId}`;
}

function mapPosition(position: PolymarketDataPosition): PolymarketWalletPosition | null {
  const size = finiteNumber(position.size);
  if (size <= 0) return null;

  const currentPrice = Math.max(0, finiteNumber(position.curPrice));
  const cashPnl = finiteNumber(position.cashPnl);
  const realizedPnl = finiteNumber(position.realizedPnl);
  const totalPnl = cashPnl + realizedPnl;
  const title = positionTitle(position);

  return {
    conditionId: position.conditionId,
    title,
    outcome: position.outcome?.trim() || "Yes",
    category: inferCategoryFromText(title),
    size,
    currentPrice,
    notionalValue: size * currentPrice,
    cashPnl,
    realizedPnl,
    totalPnl,
    updatedAt: isoFromSeconds(position.timestamp),
  };
}

function mapTrade(trade: PolymarketDataTrade, index: number): PolymarketWalletTrade {
  const title = tradeTitle(trade);
  const size = finiteNumber(trade.size);
  const price = Math.max(0, finiteNumber(trade.price));

  return {
    id: trade.id ?? `${trade.conditionId}-${trade.timestamp}-${trade.side}-${index}`,
    conditionId: trade.conditionId,
    title,
    category: inferCategoryFromText(title),
    side: trade.side,
    outcome: trade.outcome?.trim() || "Yes",
    size,
    price,
    notionalValue: size * price,
    timestamp: isoFromSeconds(trade.timestamp),
  };
}

function sortPositions(positions: PolymarketWalletPosition[]): PolymarketWalletPosition[] {
  return [...positions].sort((a, b) => {
    if (b.notionalValue !== a.notionalValue) return b.notionalValue - a.notionalValue;
    return b.totalPnl - a.totalPnl;
  });
}

function sortTrades(trades: PolymarketWalletTrade[]): PolymarketWalletTrade[] {
  return [...trades].sort((a, b) => {
    const aTime = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const bTime = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return bTime - aTime;
  });
}

async function fetchTradesSince(
  walletAddress: string,
  floorSeconds: number
): Promise<PolymarketDataTrade[]> {
  const all: PolymarketDataTrade[] = [];

  for (let offset = 0; offset < RECENT_TRADES_MAX_RECORDS; offset += RECENT_TRADES_PAGE_SIZE) {
    const page = await getPolymarketUserTrades(walletAddress, {
      limit: RECENT_TRADES_PAGE_SIZE,
      offset,
      takerOnly: false,
    });

    if (!Array.isArray(page) || page.length === 0) {
      break;
    }

    all.push(...page);

    const pageHasOlderTrade = page.some(
      (trade) => Number.isFinite(Number(trade.timestamp)) && Number(trade.timestamp) < floorSeconds
    );

    if (page.length < RECENT_TRADES_PAGE_SIZE || pageHasOlderTrade) {
      break;
    }
  }

  return all.filter(
    (trade) => Number.isFinite(Number(trade.timestamp)) && Number(trade.timestamp) >= floorSeconds
  );
}

function buildSummary(
  positions: PolymarketWalletPosition[],
  trades: PolymarketWalletTrade[]
): PolymarketWalletSummary {
  const summary = positions.reduce(
    (acc, position) => {
      acc.openPositions += 1;
      acc.notionalValue += position.notionalValue;
      acc.cashPnl += position.cashPnl;
      acc.realizedPnl += position.realizedPnl;
      acc.totalPnl += position.totalPnl;
      return acc;
    },
    {
      openPositions: 0,
      notionalValue: 0,
      cashPnl: 0,
      realizedPnl: 0,
      totalPnl: 0,
    }
  );

  const timestamps = [...positions.map((item) => item.updatedAt), ...trades.map((item) => item.timestamp)]
    .filter((item): item is string => Boolean(item))
    .map((item) => new Date(item).getTime())
    .filter((item) => Number.isFinite(item));

  const lastUpdated = timestamps.length > 0
    ? new Date(Math.max(...timestamps)).toISOString()
    : null;

  return {
    ...summary,
    recentTradeCount: trades.length,
    lastUpdated,
  };
}

function buildCategoryBreakdown(
  positions: PolymarketWalletPosition[],
  trades: PolymarketWalletTrade[]
): PolymarketWalletCategoryBreakdown[] {
  const breakdown = new Map<string, PolymarketWalletCategoryBreakdown>();

  for (const position of positions) {
    const current = breakdown.get(position.category) ?? {
      category: position.category,
      positionCount: 0,
      tradeCount: 0,
      notionalValue: 0,
      totalPnl: 0,
    };

    current.positionCount += 1;
    current.notionalValue += position.notionalValue;
    current.totalPnl += position.totalPnl;
    breakdown.set(position.category, current);
  }

  for (const trade of trades) {
    const current = breakdown.get(trade.category) ?? {
      category: trade.category,
      positionCount: 0,
      tradeCount: 0,
      notionalValue: 0,
      totalPnl: 0,
    };

    current.tradeCount += 1;
    breakdown.set(trade.category, current);
  }

  return [...breakdown.values()].sort((a, b) => {
    if (b.notionalValue !== a.notionalValue) return b.notionalValue - a.notionalValue;
    if (b.totalPnl !== a.totalPnl) return b.totalPnl - a.totalPnl;
    return a.category.localeCompare(b.category);
  });
}

function buildCategoryPerformance(
  positions: PolymarketWalletPosition[],
  trades: PolymarketWalletTrade[]
): PolymarketWalletCategoryPerformance[] {
  const byCategory = new Map<string, PolymarketWalletCategoryPerformance>();

  function current(category: string): PolymarketWalletCategoryPerformance {
    const existing = byCategory.get(category);
    if (existing) return existing;

    const next = {
      category,
      tradeCount: 0,
      buyCount: 0,
      sellCount: 0,
      volume: 0,
      notionalValue: 0,
      totalPnl: 0,
    };
    byCategory.set(category, next);
    return next;
  }

  for (const trade of trades) {
    const item = current(trade.category);
    item.tradeCount += 1;
    item.volume += trade.notionalValue;
    if (trade.side === "BUY") item.buyCount += 1;
    if (trade.side === "SELL") item.sellCount += 1;
  }

  for (const position of positions) {
    const item = current(position.category);
    item.notionalValue += position.notionalValue;
    item.totalPnl += position.totalPnl;
  }

  return [...byCategory.values()].sort((a, b) => {
    if (b.totalPnl !== a.totalPnl) return b.totalPnl - a.totalPnl;
    if (b.volume !== a.volume) return b.volume - a.volume;
    return a.category.localeCompare(b.category);
  });
}

function dateKeyFromIso(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function buildActivity(
  trades: PolymarketWalletTrade[],
  windowStartMs: number,
  windowEndMs: number
): PolymarketWalletActivityPoint[] {
  const days = new Map<string, PolymarketWalletActivityPoint>();

  for (
    let cursor = new Date(windowStartMs);
    cursor.getTime() <= windowEndMs;
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000)
  ) {
    const date = cursor.toISOString().slice(0, 10);
    days.set(date, {
      date,
      tradeCount: 0,
      buyCount: 0,
      sellCount: 0,
      volume: 0,
    });
  }

  for (const trade of trades) {
    const key = dateKeyFromIso(trade.timestamp);
    if (!key) continue;

    const day = days.get(key);
    if (!day) continue;

    day.tradeCount += 1;
    day.volume += trade.notionalValue;
    if (trade.side === "BUY") day.buyCount += 1;
    if (trade.side === "SELL") day.sellCount += 1;
  }

  return [...days.values()];
}

function pickBestPosition(positions: PolymarketWalletPosition[]): PolymarketWalletPosition | null {
  return [...positions].sort((a, b) => b.totalPnl - a.totalPnl)[0] ?? null;
}

function pickWorstPosition(positions: PolymarketWalletPosition[]): PolymarketWalletPosition | null {
  return [...positions].sort((a, b) => a.totalPnl - b.totalPnl)[0] ?? null;
}

function buildThemes(
  analytics: Omit<PolymarketWalletAnalytics30d, "themes">,
  categoryPerformance: PolymarketWalletCategoryPerformance[]
): string[] {
  const themes: string[] = [];
  const mostTraded = [...categoryPerformance].sort((a, b) => b.tradeCount - a.tradeCount)[0];
  const profitable = categoryPerformance.filter((item) => item.totalPnl > 0);

  if (mostTraded && mostTraded.tradeCount > 0) {
    themes.push(`${mostTraded.category} is your most active 30-day category.`);
  }

  if (analytics.bestCategory) {
    themes.push(`${analytics.bestCategory} is your strongest marked category.`);
  }

  if (profitable.length >= 2) {
    themes.push(`You have positive marked P&L in ${profitable.slice(0, 2).map((item) => item.category).join(" and ")}.`);
  }

  if (analytics.buyCount > analytics.sellCount * 1.5) {
    themes.push("Your recent flow leans toward building positions rather than exiting them.");
  } else if (analytics.sellCount > analytics.buyCount * 1.5) {
    themes.push("Your recent flow leans toward trimming or closing positions.");
  }

  if (themes.length === 0) {
    themes.push("The last 30 days show a mixed wallet profile with no dominant profit theme yet.");
  }

  return themes.slice(0, 4);
}

function buildAnalytics30d(
  positions: PolymarketWalletPosition[],
  trades: PolymarketWalletTrade[],
  categoryPerformance: PolymarketWalletCategoryPerformance[],
  nowMs: number
): PolymarketWalletAnalytics30d {
  const windowStartMs = nowMs - THIRTY_DAYS_MS;
  const bestCategory = categoryPerformance.find((item) => item.totalPnl > 0)?.category
    ?? categoryPerformance[0]?.category
    ?? null;
  const worstCategory = [...categoryPerformance].reverse().find((item) => item.totalPnl < 0)?.category
    ?? null;
  const base = {
    windowStart: new Date(windowStartMs).toISOString(),
    windowEnd: new Date(nowMs).toISOString(),
    tradeCount: trades.length,
    buyCount: trades.filter((trade) => trade.side === "BUY").length,
    sellCount: trades.filter((trade) => trade.side === "SELL").length,
    volume: trades.reduce((sum, trade) => sum + trade.notionalValue, 0),
    bestCategory,
    worstCategory,
    bestPosition: pickBestPosition(positions),
    worstPosition: pickWorstPosition(positions),
    activity: buildActivity(trades, windowStartMs, nowMs),
  };

  return {
    ...base,
    themes: buildThemes(base, categoryPerformance),
  };
}

function scorePersonalFit(args: {
  marketCategory: string;
  focusCategories: Set<string>;
  yesPrice: number;
  volume: number;
  maxVolume: number;
}): number {
  const categoryScore = args.focusCategories.has(args.marketCategory) ? 1 : 0.35;
  const liquidityScore = args.maxVolume > 0
    ? Math.log10(args.volume + 1) / Math.log10(args.maxVolume + 1)
    : 0.2;
  const probabilityBalance = 1 - Math.min(1, Math.abs(args.yesPrice - 0.5) / 0.5);
  return Number((categoryScore * 0.5 + liquidityScore * 0.3 + probabilityBalance * 0.2).toFixed(4));
}

async function buildRecommendedMarkets(
  categoryPerformance: PolymarketWalletCategoryPerformance[]
): Promise<PolymarketWalletRecommendedMarket[]> {
  const focusCategories = categoryPerformance
    .filter((item) => item.totalPnl > 0)
    .sort((a, b) => b.totalPnl - a.totalPnl)
    .map((item) => item.category)
    .slice(0, 3);

  const fallbackCategories = categoryPerformance
    .sort((a, b) => b.tradeCount - a.tradeCount)
    .map((item) => item.category)
    .slice(0, 2);

  const categories = new Set(focusCategories.length > 0 ? focusCategories : fallbackCategories);
  if (categories.size === 0) {
    return [];
  }

  try {
    const markets = (await getLivePolymarketEdgeMarkets({
      limit: 160,
      sort: "volume_desc",
    })).filter((market) => categories.has(market.category));

    const maxVolume = Math.max(0, ...markets.map((market) => market.volume));

    return markets
      .map((market) => {
        const personalFit = scorePersonalFit({
          marketCategory: market.category,
          focusCategories: categories,
          yesPrice: market.yesPrice,
          volume: market.volume,
          maxVolume,
        });
        const category = categoryPerformance.find((item) => item.category === market.category);
        const rationale = [
          category && category.totalPnl > 0
            ? `${market.category} is one of your strongest marked categories.`
            : `${market.category} is one of your most active recent categories.`,
          "Market-implied chance comes from the current YES price.",
        ];

        if (market.volume > 0) {
          rationale.push("Higher liquidity may support cleaner entries and exits.");
        }

        return {
          marketId: market.id,
          title: market.title,
          category: market.category,
          yesPrice: market.yesPrice,
          marketImpliedChance: market.yesPrice,
          volume: market.volume,
          expiresAt: market.expiresAt,
          personalFit,
          rationale,
          externalUrl: market.externalUrl,
        };
      })
      .sort((a, b) => b.personalFit - a.personalFit)
      .slice(0, 6);
  } catch {
    return [];
  }
}

function buildWrapped(
  analytics30d: PolymarketWalletAnalytics30d,
  recommendedMarkets: PolymarketWalletRecommendedMarket[]
): PolymarketWalletWrapped {
  const activeDays = analytics30d.activity.filter((item) => item.tradeCount > 0).length;
  const tradingPersonality = analytics30d.bestCategory
    ? activeDays >= 10
      ? `${analytics30d.bestCategory} power user`
      : `${analytics30d.bestCategory} specialist`
    : activeDays >= 10
      ? "High-frequency explorer"
      : "Selective market scout";

  return {
    topCategory: analytics30d.bestCategory,
    biggestWinTitle: analytics30d.bestPosition?.title ?? null,
    biggestDragTitle: analytics30d.worstPosition?.title ?? null,
    tradingPersonality,
    nextMarketsToWatch: recommendedMarkets.slice(0, 3).map((market) => market.title),
  };
}

async function resolveWallet(walletAddress: string): Promise<{
  requestedWallet: string;
  resolvedWallet: string;
  usedProxyWallet: boolean;
  profile: PolymarketWalletProfile;
}> {
  const requestedWallet = normalizeWalletAddress(walletAddress);

  if (!requestedWallet) {
    throw new Error("walletAddress is required in 0x... format.");
  }

  const rawProfile = await getPolymarketPublicProfile(requestedWallet);
  const profile = normalizeProfile(rawProfile);
  const resolvedWallet = profile.proxyWallet ?? requestedWallet;

  return {
    requestedWallet,
    resolvedWallet,
    usedProxyWallet: resolvedWallet !== requestedWallet,
    profile,
  };
}

export async function buildPolymarketWalletDashboard(
  walletAddress: string,
  options: { nowMs?: number } = {}
): Promise<PolymarketWalletDashboardPayload> {
  const nowMs = options.nowMs ?? Date.now();
  const floorSeconds = Math.floor((nowMs - THIRTY_DAYS_MS) / 1000);
  const wallet = await resolveWallet(walletAddress);
  const [rawPositions, rawTrades] = await Promise.all([
    getPolymarketUserPositions(wallet.resolvedWallet, { limit: POSITIONS_LIMIT }),
    fetchTradesSince(wallet.resolvedWallet, floorSeconds),
  ]);

  const positions = sortPositions(
    rawPositions
      .map((position) => mapPosition(position))
      .filter((position): position is PolymarketWalletPosition => Boolean(position))
  );
  const recentTrades = sortTrades(rawTrades.map((trade, index) => mapTrade(trade, index)));
  const summary = buildSummary(positions, recentTrades);
  const categoryBreakdown = buildCategoryBreakdown(positions, recentTrades);
  const categoryPerformance = buildCategoryPerformance(positions, recentTrades);
  const analytics30d = buildAnalytics30d(positions, recentTrades, categoryPerformance, nowMs);
  const recommendedMarkets = await buildRecommendedMarkets(categoryPerformance);
  const wrapped = buildWrapped(analytics30d, recommendedMarkets);

  const payloadWithoutSnapshot: PolymarketWalletDashboardPayload = {
    source: "polymarket",
    requestedWallet: wallet.requestedWallet,
    resolvedWallet: wallet.resolvedWallet,
    usedProxyWallet: wallet.usedProxyWallet,
    profile: wallet.profile,
    summary,
    positions,
    recentTrades,
    categoryBreakdown,
    analytics30d,
    categoryPerformance,
    recommendedMarkets,
    wrapped,
    snapshotId: "",
  };
  const snapshotId = await storeWalletSnapshot(payloadWithoutSnapshot);

  return {
    ...payloadWithoutSnapshot,
    snapshotId,
  };
}

export const __internal = {
  buildCategoryBreakdown,
  buildActivity,
  buildAnalytics30d,
  buildCategoryPerformance,
  buildRecommendedMarkets,
  buildSummary,
  fetchTradesSince,
  mapPosition,
  mapTrade,
  resolveWallet,
  scorePersonalFit,
  sortPositions,
  sortTrades,
};
