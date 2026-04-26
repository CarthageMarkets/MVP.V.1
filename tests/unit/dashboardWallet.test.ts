import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPolymarketWalletDashboard } from "@/modules/dashboard/polymarket-wallet";
import * as livePolymarket from "@/modules/edge/live-polymarket";
import * as polymarket from "@/modules/ingestion/polymarket";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("polymarket wallet dashboard composer", () => {
  it("normalizes wallet input before composing the payload", async () => {
    vi.spyOn(polymarket, "getPolymarketPublicProfile").mockResolvedValue(null);
    vi.spyOn(polymarket, "getPolymarketUserPositions").mockResolvedValue([]);
    vi.spyOn(polymarket, "getPolymarketUserTrades").mockResolvedValue([]);
    vi.spyOn(livePolymarket, "getLivePolymarketEdgeMarkets").mockResolvedValue([]);

    const payload = await buildPolymarketWalletDashboard("ABCDEFABCDEFABCDEFABCDEFABCDEFABCDEFABCD");

    expect(payload.requestedWallet).toBe("0xabcdefabcdefabcdefabcdefabcdefabcdefabcd");
    expect(payload.resolvedWallet).toBe("0xabcdefabcdefabcdefabcdefabcdefabcdefabcd");
  });

  it("switches to the linked proxy wallet when one exists", async () => {
    vi.spyOn(polymarket, "getPolymarketPublicProfile").mockResolvedValue({
      proxyWallet: "0x2222222222222222222222222222222222222222",
      pseudonym: "Desk Alpha",
    });
    const positionsSpy = vi
      .spyOn(polymarket, "getPolymarketUserPositions")
      .mockResolvedValue([]);
    vi.spyOn(polymarket, "getPolymarketUserTrades").mockResolvedValue([]);
    vi.spyOn(livePolymarket, "getLivePolymarketEdgeMarkets").mockResolvedValue([]);

    const payload = await buildPolymarketWalletDashboard("0x1111111111111111111111111111111111111111");

    expect(payload.usedProxyWallet).toBe(true);
    expect(payload.resolvedWallet).toBe("0x2222222222222222222222222222222222222222");
    expect(payload.profile.pseudonym).toBe("Desk Alpha");
    expect(positionsSpy).toHaveBeenCalledWith("0x2222222222222222222222222222222222222222", { limit: 100 });
  });

  it("computes summary totals, breakdown, and sorted feeds", async () => {
    vi.spyOn(polymarket, "getPolymarketPublicProfile").mockResolvedValue({
      proxyWallet: null,
    });
    vi.spyOn(polymarket, "getPolymarketUserPositions").mockResolvedValue([
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "cond-eco",
        size: 5,
        cashPnl: -3,
        realizedPnl: 1,
        curPrice: 0.4,
        title: "US recession in 2026?",
        outcome: "Yes",
        timestamp: 1776988800,
      },
      {
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "cond-crypto",
        size: 20,
        cashPnl: 8,
        realizedPnl: 2,
        curPrice: 0.6,
        title: "Bitcoin above 120k in Q2?",
        outcome: "Yes",
        timestamp: 1777075200,
      },
    ]);
    vi.spyOn(polymarket, "getPolymarketUserTrades").mockResolvedValue([
      {
        id: "trade-older",
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "cond-eco",
        side: "BUY",
        outcome: "Yes",
        size: 5,
        price: 0.3,
        timestamp: 1776902400,
        title: "US recession in 2026?",
      },
      {
        id: "trade-newer",
        proxyWallet: "0x1111111111111111111111111111111111111111",
        conditionId: "cond-crypto",
        side: "SELL",
        outcome: "Yes",
        size: 10,
        price: 0.7,
        timestamp: 1777161600,
        title: "Bitcoin above 120k in Q2?",
      },
    ]);
    vi.spyOn(livePolymarket, "getLivePolymarketEdgeMarkets").mockResolvedValue([]);

    const payload = await buildPolymarketWalletDashboard("0x1111111111111111111111111111111111111111", {
      nowMs: new Date("2026-04-26T00:00:00.000Z").getTime(),
    });

    expect(payload.summary.openPositions).toBe(2);
    expect(payload.summary.notionalValue).toBe(14);
    expect(payload.summary.cashPnl).toBe(5);
    expect(payload.summary.realizedPnl).toBe(3);
    expect(payload.summary.totalPnl).toBe(8);
    expect(payload.summary.recentTradeCount).toBe(2);
    expect(payload.positions[0].conditionId).toBe("cond-crypto");
    expect(payload.recentTrades[0].id).toBe("trade-newer");
    expect(payload.categoryBreakdown[0].category).toBe("Crypto");
    expect(payload.categoryBreakdown[0].tradeCount).toBe(1);
    expect(payload.analytics30d.tradeCount).toBe(2);
    expect(payload.analytics30d.bestCategory).toBe("Crypto");
    expect(payload.categoryPerformance[0].category).toBe("Crypto");
    expect(payload.snapshotId).toBeTruthy();
  });
});
