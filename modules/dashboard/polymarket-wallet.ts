import { inferCategoryFromText } from "@/modules/edge/markets";
import { normalizeWalletAddress } from "@/modules/edge/contracts";
import {
  getPolymarketPublicProfile,
  getPolymarketUserPositions,
  getPolymarketUserTrades,
  type PolymarketDataPosition,
  type PolymarketDataTrade,
} from "@/modules/ingestion/polymarket";
import type {
  PolymarketWalletCategoryBreakdown,
  PolymarketWalletDashboardPayload,
  PolymarketWalletPosition,
  PolymarketWalletProfile,
  PolymarketWalletSummary,
  PolymarketWalletTrade,
} from "@/modules/shared/types";

const POSITIONS_LIMIT = 100;
const TRADES_LIMIT = 30;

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
  walletAddress: string
): Promise<PolymarketWalletDashboardPayload> {
  const wallet = await resolveWallet(walletAddress);
  const [rawPositions, rawTrades] = await Promise.all([
    getPolymarketUserPositions(wallet.resolvedWallet, { limit: POSITIONS_LIMIT }),
    getPolymarketUserTrades(wallet.resolvedWallet, { limit: TRADES_LIMIT }),
  ]);

  const positions = sortPositions(
    rawPositions
      .map((position) => mapPosition(position))
      .filter((position): position is PolymarketWalletPosition => Boolean(position))
  );
  const recentTrades = sortTrades(rawTrades.map((trade, index) => mapTrade(trade, index)));
  const summary = buildSummary(positions, recentTrades);
  const categoryBreakdown = buildCategoryBreakdown(positions, recentTrades);

  return {
    source: "polymarket",
    requestedWallet: wallet.requestedWallet,
    resolvedWallet: wallet.resolvedWallet,
    usedProxyWallet: wallet.usedProxyWallet,
    profile: wallet.profile,
    summary,
    positions,
    recentTrades,
    categoryBreakdown,
  };
}

export const __internal = {
  buildCategoryBreakdown,
  buildSummary,
  mapPosition,
  mapTrade,
  resolveWallet,
  sortPositions,
  sortTrades,
};
