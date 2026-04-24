import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getPolymarketCategoryByConditionIds,
  mapDashboardPolymarketToEdgeMarket,
} from "@/modules/edge/live-polymarket";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("mapDashboardPolymarketToEdgeMarket", () => {
  it("maps dashboard feed item to edge market shape", () => {
    const input = {
      id: "123",
      slug: "btc-200k",
      question: "Bitcoin above $200k by EOY?",
      eventSlug: "bitcoin-2026",
      endDateIso: "2026-12-31T00:00:00Z",
      outcomes: '["Yes","No"]',
      outcomePrices: '["0.22","0.78"]',
      volume24hr: 10000,
      volume: 500000,
      tags: [{ slug: "crypto", label: "Crypto" }],
      events: [{ slug: "bitcoin-2026", title: "Bitcoin 2026" }],
      active: true,
      closed: false,
    };

    const mapped = mapDashboardPolymarketToEdgeMarket(input);
    expect(mapped).not.toBeNull();
    if (!mapped) return;

    expect(mapped.id).toBe("poly-123");
    expect(mapped.exchange).toBe("polymarket");
    expect(mapped.yesPrice).toBe(0.22);
    expect(mapped.noPrice).toBe(0.78);
    expect(mapped.category).toBe("Crypto");
    expect(mapped.externalUrl).toBe("https://polymarket.com/event/bitcoin-2026");
    expect(mapped.live).toBe(true);
  });

  it("classifies Netherlands FIFA market as Sports (not Crypto)", () => {
    const input = {
      id: "558941",
      slug: "will-netherlands-win-the-2026-fifa-world-cup-739",
      question: "Will Netherlands win the 2026 FIFA World Cup?",
      eventSlug: "2026-fifa-world-cup-winner",
      endDateIso: "2026-07-20T00:00:00Z",
      outcomes: '["Yes","No"]',
      outcomePrices: '["0.03","0.97"]',
      volume24hr: 247721.49,
      volume: 15186339.05,
      tags: [{ slug: "sports", label: "Sports" }],
      events: [{ slug: "2026-fifa-world-cup-winner", title: "2026 FIFA World Cup Winner" }],
      active: true,
      closed: false,
    };

    const mapped = mapDashboardPolymarketToEdgeMarket(input);
    expect(mapped).not.toBeNull();
    if (!mapped) return;
    expect(mapped.category).toBe("Sports");
  });

  it("uses Polymarket tags as the primary category source", () => {
    const input = {
      id: "998",
      slug: "eth-in-title-but-sports-tag",
      question: "Will ETH sponsor this FIFA team?",
      eventSlug: "sports-event",
      endDateIso: "2026-07-20T00:00:00Z",
      outcomes: '["Yes","No"]',
      outcomePrices: '["0.51","0.49"]',
      volume24hr: 100,
      volume: 1000,
      tags: [{ slug: "sports", label: "Sports" }],
      events: [{ slug: "sports-event", title: "Sports Event" }],
      active: true,
      closed: false,
    };

    const mapped = mapDashboardPolymarketToEdgeMarket(input);
    expect(mapped).not.toBeNull();
    if (!mapped) return;
    expect(mapped.category).toBe("Sports");
  });

  it("returns null when no category tag can be resolved", () => {
    const input = {
      id: "999",
      slug: "untagged-market",
      question: "Untagged market?",
      outcomes: '["Yes","No"]',
      outcomePrices: '["0.5","0.5"]',
      volume24hr: 100,
      volume: 5000,
      tags: [{ slug: "all", label: "All" }],
      active: true,
      closed: false,
    };

    const mapped = mapDashboardPolymarketToEdgeMarket(input);
    expect(mapped).toBeNull();
  });
});

describe("getPolymarketCategoryByConditionIds", () => {
  it("maps categories from tags keyed by condition id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            conditionId: "0xabc",
            tags: [{ slug: "sports" }],
          },
          {
            conditionId: "0xdef",
            tags: [{ slug: "crypto" }],
          },
        ]),
        { status: 200 }
      )
    );

    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await getPolymarketCategoryByConditionIds(["0xabc", "0xdef"]);
    expect(result.get("0xabc")).toBe("Sports");
    expect(result.get("0xdef")).toBe("Crypto");
  });
});
