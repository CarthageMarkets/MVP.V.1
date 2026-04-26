import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/dashboard/polymarket/wallet/route";
import * as dashboardModule from "@/modules/dashboard/polymarket-wallet";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("/api/dashboard/polymarket/wallet", () => {
  it("rejects invalid wallet addresses", async () => {
    const response = await GET(
      new Request("http://localhost/api/dashboard/polymarket/wallet?walletAddress=bad")
    );

    expect(response.status).toBe(400);
  });

  it("returns the aggregated wallet payload", async () => {
    vi.spyOn(dashboardModule, "buildPolymarketWalletDashboard").mockResolvedValue({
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
        notionalValue: 1234,
        cashPnl: 50,
        realizedPnl: -10,
        totalPnl: 40,
        recentTradeCount: 3,
        lastUpdated: "2026-04-24T12:00:00.000Z",
      },
      positions: [],
      recentTrades: [],
      categoryBreakdown: [],
      analytics30d: {
        windowStart: "2026-03-25T12:00:00.000Z",
        windowEnd: "2026-04-24T12:00:00.000Z",
        tradeCount: 0,
        buyCount: 0,
        sellCount: 0,
        volume: 0,
        bestCategory: null,
        worstCategory: null,
        bestPosition: null,
        worstPosition: null,
        activity: [],
        themes: [],
      },
      categoryPerformance: [],
      recommendedMarkets: [],
      wrapped: {
        topCategory: null,
        biggestWinTitle: null,
        biggestDragTitle: null,
        tradingPersonality: "Selective market scout",
        nextMarketsToWatch: [],
      },
      snapshotId: "snapshot-1",
    });

    const response = await GET(
      new Request("http://localhost/api/dashboard/polymarket/wallet?walletAddress=0x1111111111111111111111111111111111111111")
    );
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { usedProxyWallet: boolean; resolvedWallet: string };
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.usedProxyWallet).toBe(true);
    expect(payload.data?.resolvedWallet).toBe("0x2222222222222222222222222222222222222222");
  });

  it("returns 502 when the upstream composer fails", async () => {
    vi.spyOn(dashboardModule, "buildPolymarketWalletDashboard").mockRejectedValue(new Error("boom"));

    const response = await GET(
      new Request("http://localhost/api/dashboard/polymarket/wallet?walletAddress=0x1111111111111111111111111111111111111111")
    );

    expect(response.status).toBe(502);
  });
});
