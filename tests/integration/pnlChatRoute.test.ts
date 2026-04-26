import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/dashboard/pnl-chat/route";
import * as pnlChat from "@/modules/dashboard/pnl-chat";
import * as snapshotStore from "@/modules/dashboard/wallet-snapshot-store";
import type { PolymarketWalletDashboardPayload } from "@/modules/shared/types";

const snapshot: PolymarketWalletDashboardPayload = {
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
    openPositions: 1,
    notionalValue: 10,
    cashPnl: 2,
    realizedPnl: 1,
    totalPnl: 3,
    recentTradeCount: 1,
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
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("/api/dashboard/pnl-chat", () => {
  it("validates the incoming body", async () => {
    const response = await POST(
      new Request("http://localhost/api/dashboard/pnl-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "" }),
      })
    );

    expect(response.status).toBe(400);
  });

  it("returns wallet-aware chat analysis", async () => {
    vi.spyOn(pnlChat, "answerPnlChat").mockResolvedValue({
      answer: "Crypto is your strongest category right now.",
      citations: [],
      source: "fallback",
    });

    const response = await POST(
      new Request("http://localhost/api/dashboard/pnl-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Which category made me the most profit?",
          snapshot,
        }),
      })
    );
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { answer: string };
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.answer).toContain("strongest category");
  });

  it("loads wallet context by snapshotId", async () => {
    vi.spyOn(snapshotStore, "getWalletSnapshot").mockResolvedValue(snapshot);
    vi.spyOn(pnlChat, "answerPnlChat").mockResolvedValue({
      answer: "Crypto is strongest from the cached snapshot.",
      citations: [],
      source: "fallback",
    });

    const response = await POST(
      new Request("http://localhost/api/dashboard/pnl-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Where did I make profit?",
          snapshotId: "snapshot-1",
        }),
      })
    );
    const payload = (await response.json()) as {
      ok: boolean;
      data?: { answer: string };
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.answer).toContain("cached snapshot");
  });

  it("rejects missing or expired snapshots", async () => {
    vi.spyOn(snapshotStore, "getWalletSnapshot").mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost/api/dashboard/pnl-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Where did I make profit?",
          snapshotId: "expired",
        }),
      })
    );

    expect(response.status).toBe(400);
  });
});
