import { describe, expect, it } from "vitest";
import { fetchPolymarketMarkets } from "@/modules/ingestion/polymarket";

describe("fetchPolymarketMarkets", () => {
  it("maps outcomes/prices into yes/no fields", async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify([
          {
            title: "US Election",
            slug: "us-election",
            markets: [
              {
                id: "123",
                slug: "winner-2028",
                question: "Will X win?",
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.62","0.38"]',
                active: true,
                closed: false,
                endDate: "2026-12-01T00:00:00.000Z",
                volume24hr: 50000
              }
            ]
          }
        ]),
        { status: 200 }
      );

    const markets = await fetchPolymarketMarkets({ limit: 10 }, mockFetch as typeof fetch);

    expect(markets).toHaveLength(1);
    expect(markets[0].yesPrice).toBe(0.62);
    expect(markets[0].noPrice).toBe(0.38);
    expect(markets[0].eventTitle).toBe("US Election");
  });

  it("filters out closed/inactive markets", async () => {
    const mockFetch = async () =>
      new Response(
        JSON.stringify([
          {
            title: "Event",
            slug: "event",
            markets: [
              {
                id: "1",
                question: "active",
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.5","0.5"]',
                active: true,
                closed: false
              },
              {
                id: "2",
                question: "inactive",
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.4","0.6"]',
                active: false,
                closed: false
              },
              {
                id: "3",
                question: "closed",
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.4","0.6"]',
                active: true,
                closed: true
              }
            ]
          }
        ]),
        { status: 200 }
      );

    const markets = await fetchPolymarketMarkets({ limit: 10 }, mockFetch as typeof fetch);

    expect(markets).toHaveLength(1);
    expect(markets[0].id).toBe("1");
  });

  it("throws on non-200 responses", async () => {
    const mockFetch = async () => new Response("fail", { status: 500 });

    await expect(
      fetchPolymarketMarkets({ limit: 10 }, mockFetch as typeof fetch)
    ).rejects.toThrow("Polymarket fetch failed: 500");
  });
});
