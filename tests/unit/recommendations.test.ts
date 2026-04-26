import { describe, expect, it } from "vitest";
import type {
  PolymarketDataPosition,
  PolymarketDataTrade,
} from "@/modules/ingestion/polymarket";
import type { Market, MarketCategory } from "@/modules/edge/markets";
import { __internal, parseRecommendationCategory } from "@/modules/edge/recommendations";

const markets: Market[] = [
  {
    id: "poly-101",
    ticker: "m101",
    title: "BTC > 120k",
    event: "BTC",
    category: "Crypto",
    exchange: "polymarket",
    yesPrice: 0.62,
    noPrice: 0.38,
    volume: 1_200_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
  {
    id: "poly-102",
    ticker: "m102",
    title: "ETH > 6k",
    event: "ETH",
    category: "Crypto",
    exchange: "polymarket",
    yesPrice: 0.58,
    noPrice: 0.42,
    volume: 900_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
  {
    id: "poly-103",
    ticker: "m103",
    title: "SOL > 500",
    event: "SOL",
    category: "Crypto",
    exchange: "polymarket",
    yesPrice: 0.51,
    noPrice: 0.49,
    volume: 700_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
  {
    id: "poly-104",
    ticker: "m104",
    title: "US recession",
    event: "Macro",
    category: "Economics",
    exchange: "polymarket",
    yesPrice: 0.28,
    noPrice: 0.72,
    volume: 2_200_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
  {
    id: "poly-105",
    ticker: "m105",
    title: "Dem wins 2028",
    event: "Election",
    category: "Politics",
    exchange: "polymarket",
    yesPrice: 0.49,
    noPrice: 0.51,
    volume: 1_600_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
  {
    id: "poly-106",
    ticker: "m106",
    title: "AGI in 2027",
    event: "AI",
    category: "Tech",
    exchange: "polymarket",
    yesPrice: 0.2,
    noPrice: 0.8,
    volume: 1_300_000,
    status: "open",
    expiresAt: "2027-12-31T00:00:00Z",
  },
];

describe("recommendation ranking", () => {
  it("keeps at least 3 markets from the best category in top 5", () => {
    const ranked = __internal.rankMarkets(
      markets,
      "Crypto",
      {
        preferredCategories: ["Crypto"],
        riskLevel: "medium",
        horizon: "medium",
      },
      5
    );

    expect(ranked).toHaveLength(5);
    expect(ranked.slice(0, 3).every((item) => item.category === "Crypto")).toBe(true);
  });

  it("uses onboarding preferences when best category is not available", () => {
    const ranked = __internal.rankMarkets(
      markets,
      "Tech",
      {
        preferredCategories: ["Tech"],
        riskLevel: "medium",
        horizon: "medium",
      },
      5
    );

    expect(ranked[0].category).toBe("Tech");
  });

  it("returns fewer than 5 when category set is small", () => {
    const ranked = __internal.rankMarkets(
      markets.slice(0, 2),
      "Crypto",
      {
        preferredCategories: ["Crypto"],
        riskLevel: "medium",
        horizon: "medium",
      },
      5
    );

    expect(ranked).toHaveLength(2);
  });
});

describe("trade pnl aggregation", () => {
  it("computes category pnl from selected trades", () => {
    const trades: PolymarketDataTrade[] = [
      {
        id: "t1",
        conditionId: "0xaaa",
        side: "BUY",
        outcome: "Yes",
        size: 10,
        price: 0.4,
        timestamp: Math.floor(new Date("2026-04-22T00:00:00Z").getTime() / 1000),
        proxyWallet: "0x1111111111111111111111111111111111111111",
        title: "Bitcoin above 120k in Q2?",
      },
      {
        id: "t2",
        conditionId: "0xbbb",
        side: "BUY",
        outcome: "Yes",
        size: 10,
        price: 0.3,
        timestamp: Math.floor(new Date("2026-03-10T00:00:00Z").getTime() / 1000),
        proxyWallet: "0x1111111111111111111111111111111111111111",
        title: "US recession in 2026?",
      },
    ];

    const positions: PolymarketDataPosition[] = [
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "0xaaa",
        size: 10,
        cashPnl: 2,
        realizedPnl: 0,
        curPrice: 0.6,
        title: "Bitcoin above 120k in Q2?",
        outcome: "Yes",
      },
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "0xbbb",
        size: 10,
        cashPnl: -0.2,
        realizedPnl: 0,
        curPrice: 0.28,
        title: "US recession in 2026?",
        outcome: "Yes",
      },
    ];

    const known = new Map<string, MarketCategory>([
      ["0xaaa", "Crypto"],
      ["0xbbb", "Economics"],
    ]);
    const result = __internal.computeTradeCategoryPnl(trades, positions, known);
    expect(result?.bestCategory).toBe("Crypto");
    expect(result?.byCategory.has("Economics")).toBe(true);
  });

  it("uses known condition categories before title inference", () => {
    const trades: PolymarketDataTrade[] = [
      {
        id: "t1",
        conditionId: "0xabc",
        side: "BUY",
        outcome: "Yes",
        size: 5,
        price: 0.4,
        timestamp: Math.floor(new Date("2026-04-22T00:00:00Z").getTime() / 1000),
        proxyWallet: "0x1111111111111111111111111111111111111111",
        title: "Will ETH sponsor this FIFA team?",
      },
    ];

    const positions: PolymarketDataPosition[] = [
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "0xabc",
        size: 5,
        cashPnl: 0,
        realizedPnl: 0,
        curPrice: 0.6,
        title: "Will ETH sponsor this FIFA team?",
        outcome: "Yes",
      },
    ];

    const known = new Map<string, MarketCategory>([["0xabc", "Sports"]]);
    const result = __internal.computeTradeCategoryPnl(trades, positions, known);
    expect(result?.bestCategory).toBe("Sports");
  });

  it("returns null when condition category tags are missing", () => {
    const trades: PolymarketDataTrade[] = [
      {
        id: "t1",
        conditionId: "0xabc",
        side: "BUY",
        outcome: "Yes",
        size: 5,
        price: 0.4,
        timestamp: Math.floor(new Date("2026-04-22T00:00:00Z").getTime() / 1000),
        proxyWallet: "0x1111111111111111111111111111111111111111",
        title: "Will ETH sponsor this FIFA team?",
      },
    ];

    const positions: PolymarketDataPosition[] = [
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "0xabc",
        size: 5,
        cashPnl: 0,
        realizedPnl: 0,
        curPrice: 0.6,
        title: "Will ETH sponsor this FIFA team?",
        outcome: "Yes",
      },
    ];

    const result = __internal.computeTradeCategoryPnl(trades, positions);
    expect(result).toBeNull();
  });
});

describe("trade selection", () => {
  it("prefers last 3 months when sample has at least 10 trades", () => {
    const nowMs = new Date("2026-04-24T00:00:00Z").getTime();
    const baseTs = Math.floor(nowMs / 1000);
    const recent = Array.from({ length: 12 }).map((_, index) => ({
      id: `r${index}`,
      conditionId: "0xaaa",
      side: "BUY" as const,
      outcome: "Yes",
      size: 1,
      price: 0.4,
      timestamp: baseTs - index * 24 * 60 * 60,
      proxyWallet: "0x1111111111111111111111111111111111111111",
      title: "Bitcoin above 120k in Q2?",
    }));

    const selected = __internal.selectTradesForRecommendation(recent, nowMs);
    expect(selected.basis).toBe("three_months");
    expect(selected.trades.length).toBe(12);
  });

  it("falls back to latest 10 trades when 3-month sample is small", () => {
    const nowMs = new Date("2026-04-24T00:00:00Z").getTime();
    const baseTs = Math.floor(nowMs / 1000);
    const mixed = Array.from({ length: 15 }).map((_, index) => ({
      id: `m${index}`,
      conditionId: "0xaaa",
      side: "BUY" as const,
      outcome: "Yes",
      size: 1,
      price: 0.4,
      timestamp:
        index < 6
          ? baseTs - index * 24 * 60 * 60
          : baseTs - (120 + index) * 24 * 60 * 60,
      proxyWallet: "0x1111111111111111111111111111111111111111",
      title: "Bitcoin above 120k in Q2?",
    }));

    const selected = __internal.selectTradesForRecommendation(mixed, nowMs);
    expect(selected.basis).toBe("last_10_trades");
    expect(selected.trades.length).toBe(10);
  });
});

describe("category query parsing", () => {
  it("parses valid category values and rejects invalid ones", () => {
    expect(parseRecommendationCategory("Crypto")).toBe("Crypto");
    expect(parseRecommendationCategory("Invalid")).toBeNull();
    expect(parseRecommendationCategory("")).toBeNull();
    expect(parseRecommendationCategory(null)).toBeNull();
  });
});
