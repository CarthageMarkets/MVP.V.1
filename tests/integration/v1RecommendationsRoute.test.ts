import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/v1/recommendations/route";
import * as dashboardModule from "@/modules/dashboard/polymarket-wallet";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /v1/recommendations", () => {
  it("returns wallet-scoped recommendation cards", async () => {
    vi.spyOn(dashboardModule, "buildPolymarketWalletDashboard").mockResolvedValue({
      source: "polymarket",
      requestedWallet: "0x1111111111111111111111111111111111111111",
      resolvedWallet: "0x1111111111111111111111111111111111111111",
      usedProxyWallet: false,
      profile: {
        proxyWallet: null,
        name: null,
        pseudonym: null,
      },
      summary: {
        openPositions: 0,
        notionalValue: 0,
        cashPnl: 0,
        realizedPnl: 0,
        totalPnl: 0,
        recentTradeCount: 0,
        lastUpdated: null,
      },
      positions: [],
      recentTrades: [],
      categoryBreakdown: [],
      analytics30d: {
        windowStart: "2026-03-27T00:00:00.000Z",
        windowEnd: "2026-04-26T00:00:00.000Z",
        tradeCount: 4,
        buyCount: 3,
        sellCount: 1,
        volume: 120,
        bestCategory: "Crypto",
        worstCategory: null,
        bestPosition: null,
        worstPosition: null,
        activity: [],
        themes: ["Crypto is your strongest marked category."],
      },
      categoryPerformance: [
        {
          category: "Crypto",
          tradeCount: 4,
          buyCount: 3,
          sellCount: 1,
          volume: 120,
          notionalValue: 80,
          totalPnl: 20,
        },
      ],
      recommendedMarkets: [
        {
          marketId: "poly-1",
          title: "Bitcoin above $150k",
          category: "Crypto",
          yesPrice: 0.33,
          marketImpliedChance: 0.33,
          volume: 100000,
          expiresAt: "2026-12-31T00:00:00.000Z",
          personalFit: 0.91,
          rationale: ["Crypto is one of your strongest marked categories."],
        },
      ],
      wrapped: {
        topCategory: "Crypto",
        biggestWinTitle: null,
        biggestDragTitle: null,
        tradingPersonality: "Crypto specialist",
        nextMarketsToWatch: ["Bitcoin above $150k"],
      },
      snapshotId: "snapshot-1",
    });

    const response = await GET(
      new Request("http://localhost/v1/recommendations?walletAddress=0x1111111111111111111111111111111111111111")
    );
    const payload = (await response.json()) as {
      ok: boolean;
      data?: {
        bestCategory: string | null;
        recommendations: unknown[];
      };
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.bestCategory).toBe("Crypto");
    expect(payload.data?.recommendations).toHaveLength(1);
  });

  it("rejects invalid wallet addresses", async () => {
    const response = await GET(
      new Request("http://localhost/v1/recommendations?walletAddress=bad")
    );

    expect(response.status).toBe(400);
  });
});
