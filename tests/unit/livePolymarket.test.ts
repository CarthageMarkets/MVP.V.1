import { describe, expect, it } from "vitest";
import { mapDashboardPolymarketToEdgeMarket } from "@/modules/edge/live-polymarket";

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
      events: [{ slug: "bitcoin-2026", title: "Bitcoin 2026" }],
      active: true,
      closed: false,
    };

    const mapped = mapDashboardPolymarketToEdgeMarket(input);

    expect(mapped.id).toBe("poly-123");
    expect(mapped.exchange).toBe("polymarket");
    expect(mapped.yesPrice).toBe(0.22);
    expect(mapped.noPrice).toBe(0.78);
    expect(mapped.category).toBe("Crypto");
    expect(mapped.externalUrl).toBe("https://polymarket.com/event/bitcoin-2026");
    expect(mapped.live).toBe(true);
  });
});
