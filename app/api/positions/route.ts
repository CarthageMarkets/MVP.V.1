import { NextResponse } from "next/server";
import { getKalshiCreds, getPolymarketCreds } from "@/modules/ingestion/credentials";
import { getKalshiPositions, getKalshiBalance } from "@/modules/ingestion/kalshi";
import { getPolymarketPositions } from "@/modules/ingestion/polymarket";

type NormalizedPosition = {
  exchange: "kalshi" | "polymarket";
  marketTicker: string;
  side: "yes" | "no";
  contracts: number;
  avgPrice: number;
  currentValue: number;
};

export async function GET() {
  const [kalshiCreds, polyCreds] = await Promise.all([
    getKalshiCreds(),
    getPolymarketCreds(),
  ]);

  const positions: NormalizedPosition[] = [];
  let kalshiBalance: { balance: number; portfolioValue: number } | null = null;

  // Kalshi positions
  if (kalshiCreds) {
    try {
      const [rawPositions, rawBalance] = await Promise.all([
        getKalshiPositions(kalshiCreds),
        getKalshiBalance(kalshiCreds),
      ]);

      kalshiBalance = {
        balance: rawBalance.balance / 100,
        portfolioValue: rawBalance.portfolio_value / 100,
      };

      for (const p of rawPositions) {
        positions.push({
          exchange: "kalshi",
          marketTicker: p.market_ticker,
          side: p.side,
          contracts: p.quantity,
          avgPrice: p.average_price / 100,
          currentValue: p.market_value / 100,
        });
      }
    } catch {
      // Kalshi unavailable
    }
  }

  // Polymarket positions
  if (polyCreds) {
    try {
      const rawPositions = await getPolymarketPositions(polyCreds);

      for (const p of rawPositions) {
        positions.push({
          exchange: "polymarket",
          marketTicker: p.market_id,
          side: p.outcome.toLowerCase() === "yes" ? "yes" : "no",
          contracts: p.size,
          avgPrice: p.avg_price,
          currentValue: p.current_price * p.size,
        });
      }
    } catch {
      // Polymarket unavailable
    }
  }

  return NextResponse.json({
    positions,
    kalshiBalance,
    connected: {
      kalshi: kalshiCreds !== null,
      polymarket: polyCreds !== null,
    },
  });
}
