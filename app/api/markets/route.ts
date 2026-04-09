import { NextResponse } from "next/server";
import { getKalshiCreds, getPolymarketCreds } from "@/modules/ingestion/credentials";
import { getKalshiMarkets } from "@/modules/ingestion/kalshi";
import { getPolymarketMarkets } from "@/modules/ingestion/polymarket";
import { getMarkets, type Market } from "@/modules/edge/markets";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const exchange = url.searchParams.get("exchange") as "kalshi" | "polymarket" | null;

  const [kalshiCreds, polyCreds] = await Promise.all([
    getKalshiCreds(),
    getPolymarketCreds(),
  ]);

  const results: Market[] = [];
  let usedLive = false;

  // Try Kalshi live data
  if ((!exchange || exchange === "kalshi") && kalshiCreds) {
    try {
      const { markets } = await getKalshiMarkets(kalshiCreds, { limit: 50, status: "open" });
      for (const m of markets) {
        results.push({
          id: `kalshi-${m.ticker}`,
          ticker: m.ticker,
          title: m.title,
          event: m.event_ticker,
          category: mapKalshiCategory(m.category),
          exchange: "kalshi",
          yesPrice: m.yes_ask / 100,
          noPrice: m.no_ask / 100,
          volume: m.volume,
          status: "open",
          expiresAt: m.close_time,
        });
      }
      usedLive = true;
    } catch {
      // Fall through to stubs
    }
  }

  // Try Polymarket live data
  if ((!exchange || exchange === "polymarket") && polyCreds) {
    try {
      const markets = await getPolymarketMarkets({ limit: 50, active: true });
      for (const m of markets) {
        const yesToken = m.tokens.find((t) => t.outcome === "Yes");
        const noToken = m.tokens.find((t) => t.outcome === "No");
        results.push({
          id: `poly-${m.id}`,
          ticker: m.slug,
          title: m.question,
          event: m.event_slug,
          category: mapPolyCategory(m.category),
          exchange: "polymarket",
          yesPrice: yesToken?.price ?? 0.5,
          noPrice: noToken?.price ?? 0.5,
          volume: m.volume,
          status: m.closed ? "closed" : "open",
          expiresAt: m.end_date_iso,
        });
      }
      usedLive = true;
    } catch {
      // Fall through to stubs
    }
  }

  // Fallback to stubs if no live data
  if (results.length === 0) {
    const stubs = getMarkets(exchange ?? undefined);
    return NextResponse.json({ markets: stubs, live: false });
  }

  return NextResponse.json({ markets: results, live: usedLive });
}

function mapKalshiCategory(cat: string): Market["category"] {
  const map: Record<string, Market["category"]> = {
    "Politics": "Politics",
    "Economics": "Economics",
    "Financials": "Economics",
    "Crypto": "Crypto",
    "Sports": "Sports",
    "Climate": "Climate",
    "Science & Tech": "Tech",
    "World": "Geopolitics",
  };
  return map[cat] ?? "Politics";
}

function mapPolyCategory(cat: string): Market["category"] {
  const lower = cat.toLowerCase();
  if (lower.includes("politic")) return "Politics";
  if (lower.includes("econ") || lower.includes("financ")) return "Economics";
  if (lower.includes("crypto")) return "Crypto";
  if (lower.includes("sport")) return "Sports";
  if (lower.includes("climate") || lower.includes("weather")) return "Climate";
  if (lower.includes("tech") || lower.includes("ai")) return "Tech";
  if (lower.includes("geo") || lower.includes("world")) return "Geopolitics";
  return "Politics";
}
