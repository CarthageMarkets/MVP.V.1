import { describe, expect, it } from "vitest";
import { __internal } from "@/modules/dashboard/pnl-chat";
import type { PolymarketWalletDashboardPayload } from "@/modules/shared/types";

const snapshot: PolymarketWalletDashboardPayload = {
  source: "polymarket",
  requestedWallet: "0x1111111111111111111111111111111111111111",
  resolvedWallet: "0x2222222222222222222222222222222222222222",
  usedProxyWallet: true,
  profile: {
    proxyWallet: "0x2222222222222222222222222222222222222222",
    name: null,
    pseudonym: "Desk Alpha",
  },
  summary: {
    openPositions: 2,
    notionalValue: 14,
    cashPnl: 5,
    realizedPnl: 3,
    totalPnl: 8,
    recentTradeCount: 2,
    lastUpdated: "2026-04-24T12:00:00.000Z",
  },
  positions: [
    {
      conditionId: "cond-crypto",
      title: "Bitcoin above 120k in Q2?",
      outcome: "Yes",
      category: "Crypto",
      size: 20,
      currentPrice: 0.6,
      notionalValue: 12,
      cashPnl: 8,
      realizedPnl: 2,
      totalPnl: 10,
      updatedAt: "2026-04-24T12:00:00.000Z",
    },
    {
      conditionId: "cond-eco",
      title: "US recession in 2026?",
      outcome: "No",
      category: "Economics",
      size: 5,
      currentPrice: 0.4,
      notionalValue: 2,
      cashPnl: -3,
      realizedPnl: 1,
      totalPnl: -2,
      updatedAt: "2026-04-23T12:00:00.000Z",
    },
  ],
  recentTrades: [
    {
      id: "trade-1",
      conditionId: "cond-crypto",
      title: "Bitcoin above 120k in Q2?",
      category: "Crypto",
      side: "BUY",
      outcome: "Yes",
      size: 10,
      price: 0.55,
      notionalValue: 5.5,
      timestamp: "2026-04-24T12:00:00.000Z",
    },
    {
      id: "trade-2",
      conditionId: "cond-eco",
      title: "US recession in 2026?",
      category: "Economics",
      side: "SELL",
      outcome: "No",
      size: 5,
      price: 0.35,
      notionalValue: 1.75,
      timestamp: "2026-04-23T12:00:00.000Z",
    },
  ],
  categoryBreakdown: [
    {
      category: "Crypto",
      positionCount: 1,
      tradeCount: 1,
      notionalValue: 12,
      totalPnl: 10,
    },
    {
      category: "Economics",
      positionCount: 1,
      tradeCount: 1,
      notionalValue: 2,
      totalPnl: -2,
    },
  ],
  analytics30d: {
    windowStart: "2026-03-25T12:00:00.000Z",
    windowEnd: "2026-04-24T12:00:00.000Z",
    tradeCount: 2,
    buyCount: 1,
    sellCount: 1,
    volume: 7.25,
    bestCategory: "Crypto",
    worstCategory: "Economics",
    bestPosition: {
      conditionId: "cond-crypto",
      title: "Bitcoin above 120k in Q2?",
      outcome: "Yes",
      category: "Crypto",
      size: 20,
      currentPrice: 0.6,
      notionalValue: 12,
      cashPnl: 8,
      realizedPnl: 2,
      totalPnl: 10,
      updatedAt: "2026-04-24T12:00:00.000Z",
    },
    worstPosition: {
      conditionId: "cond-eco",
      title: "US recession in 2026?",
      outcome: "No",
      category: "Economics",
      size: 5,
      currentPrice: 0.4,
      notionalValue: 2,
      cashPnl: -3,
      realizedPnl: 1,
      totalPnl: -2,
      updatedAt: "2026-04-23T12:00:00.000Z",
    },
    activity: [],
    themes: ["Crypto is your strongest marked category."],
  },
  categoryPerformance: [
    {
      category: "Crypto",
      tradeCount: 1,
      buyCount: 1,
      sellCount: 0,
      volume: 5.5,
      notionalValue: 12,
      totalPnl: 10,
    },
    {
      category: "Economics",
      tradeCount: 1,
      buyCount: 0,
      sellCount: 1,
      volume: 1.75,
      notionalValue: 2,
      totalPnl: -2,
    },
  ],
  recommendedMarkets: [
    {
      marketId: "poly-1",
      title: "Bitcoin above $150k by year end?",
      category: "Crypto",
      yesPrice: 0.33,
      marketImpliedChance: 0.33,
      volume: 200000,
      expiresAt: "2026-12-31T00:00:00.000Z",
      personalFit: 0.9,
      rationale: ["Crypto is one of your strongest marked categories."],
    },
  ],
  wrapped: {
    topCategory: "Crypto",
    biggestWinTitle: "Bitcoin above 120k in Q2?",
    biggestDragTitle: "US recession in 2026?",
    tradingPersonality: "Crypto specialist",
    nextMarketsToWatch: ["Bitcoin above $150k by year end?"],
  },
  snapshotId: "snapshot-1",
};

describe("pnl chat fallback analysis", () => {
  it("finds the top and bottom categories by pnl", () => {
    expect(__internal.topCategoryByPnl(snapshot.categoryBreakdown)?.category).toBe("Crypto");
    expect(__internal.bottomCategoryByPnl(snapshot.categoryBreakdown)?.category).toBe("Economics");
  });

  it("builds a grounded fallback answer from the wallet snapshot", () => {
    const answer = __internal.buildFallbackAnswer(
      "In which category did I make the most profit?",
      snapshot
    );

    expect(answer).toContain("Crypto");
    expect(answer).toContain("Economics");
    expect(answer).toContain("Bitcoin above 120k in Q2?");
  });
});
