import { describe, expect, it } from "vitest";
import { sortMarkets, type Market } from "@/modules/edge/markets";

const base: Market[] = [
  {
    id: "m1",
    ticker: "M1",
    title: "One",
    event: "Event One",
    category: "Politics",
    exchange: "polymarket",
    yesPrice: 0.2,
    noPrice: 0.8,
    volume: 100,
    status: "open",
    expiresAt: "2026-06-01T00:00:00Z",
  },
  {
    id: "m2",
    ticker: "M2",
    title: "Two",
    event: "Event Two",
    category: "Politics",
    exchange: "polymarket",
    yesPrice: 0.7,
    noPrice: 0.3,
    volume: 500,
    status: "open",
    expiresAt: "2026-05-01T00:00:00Z",
  },
  {
    id: "m3",
    ticker: "M3",
    title: "Three",
    event: "Event Three",
    category: "Politics",
    exchange: "polymarket",
    yesPrice: 0.4,
    noPrice: 0.6,
    volume: 300,
    status: "open",
    expiresAt: "2026-07-01T00:00:00Z",
  },
];

describe("sortMarkets", () => {
  it("sorts by volume descending", () => {
    const out = sortMarkets(base, "volume_desc");
    expect(out.map((m) => m.id)).toEqual(["m2", "m3", "m1"]);
  });

  it("sorts by end date soonest first", () => {
    const out = sortMarkets(base, "end_soon");
    expect(out.map((m) => m.id)).toEqual(["m2", "m1", "m3"]);
  });

  it("sorts by yes price descending", () => {
    const out = sortMarkets(base, "yes_desc");
    expect(out.map((m) => m.id)).toEqual(["m2", "m3", "m1"]);
  });
});
