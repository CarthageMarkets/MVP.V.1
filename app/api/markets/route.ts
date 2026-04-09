import { NextResponse } from "next/server";
import { getDomeConfig } from "@/modules/ingestion/credentials";
import { getDomePolymarketMarkets, getDomeKalshiMarkets } from "@/modules/ingestion/dome";
import { getMarkets, type Market } from "@/modules/edge/markets";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const exchange = url.searchParams.get("exchange") as "kalshi" | "polymarket" | null;

  const domeConfig = await getDomeConfig();

  // No Dome key — return stubs
  if (!domeConfig) {
    const stubs = getMarkets(exchange ?? undefined);
    return NextResponse.json({ markets: stubs, live: false });
  }

  // Fetch live data via Dome
  const results: Market[] = [];

  try {
    if (!exchange || exchange === "polymarket") {
      const polyMarkets = await getDomePolymarketMarkets(domeConfig, { limit: 50 });
      results.push(...polyMarkets);
    }

    if (!exchange || exchange === "kalshi") {
      const kalshiMarkets = await getDomeKalshiMarkets(domeConfig, { limit: 50 });
      results.push(...kalshiMarkets);
    }
  } catch {
    // Dome API failed — fall back to stubs
    if (results.length === 0) {
      const stubs = getMarkets(exchange ?? undefined);
      return NextResponse.json({ markets: stubs, live: false });
    }
  }

  // Sort by volume descending
  results.sort((a, b) => b.volume - a.volume);

  return NextResponse.json({ markets: results, live: true });
}
