import { Header } from "@/components/ui/header";
import { MarketsTable } from "@/components/ui/markets-table";
import { EdgeSidebar } from "@/components/ui/edge-sidebar";
import { getEdgePayload } from "@/modules/edge/service";
import { getMarkets, type Exchange, type MarketCategory } from "@/modules/edge/markets";
import { getLivePolymarketEdgeMarkets } from "@/modules/edge/live-polymarket";
import { getConnectionStatus } from "@/modules/ingestion/credentials";
import type { EdgeViewMode } from "@/modules/shared/types";

function parseExchange(value: string | undefined): Exchange {
  if (value === "polymarket") return "polymarket";
  return "kalshi";
}

function parseCategory(value: string | undefined): MarketCategory | null {
  const valid: MarketCategory[] = [
    "Politics", "Economics", "Crypto", "Sports", "Climate", "Tech", "Geopolitics",
  ];
  if (value && valid.includes(value as MarketCategory)) return value as MarketCategory;
  return null;
}

function parseMode(value: string | undefined): EdgeViewMode {
  if (value === "loading" || value === "empty" || value === "error" || value === "partial") {
    return value;
  }
  return "success";
}

export default async function EdgePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const exchange = parseExchange(typeof params.exchange === "string" ? params.exchange : undefined);
  const category = parseCategory(typeof params.category === "string" ? params.category : undefined);
  const mode = parseMode(typeof params.mode === "string" ? params.mode : undefined);
  const scoreRaw = typeof params.score === "string" ? params.score : "0.92";
  const parsedScore = Number(scoreRaw);
  const score = Number.isFinite(parsedScore) ? parsedScore : 0.92;
  const gateClosed = params.gate === "closed";

  const connections = await getConnectionStatus();
  let markets = getMarkets(exchange, category ?? undefined);

  if (exchange === "polymarket") {
    try {
      markets = await getLivePolymarketEdgeMarkets({
        limit: 80,
        category,
      });
    } catch {
      markets = getMarkets(exchange, category ?? undefined);
    }
  }

  const edgeData = getEdgePayload(
    "pos-001",
    "mkt-2026-us-election",
    {
      freshnessMinutes: gateClosed ? 90 : 12,
      maxFreshnessMinutes: 60,
      ingestOk: !gateClosed,
      scoringOk: true,
    },
    {
      mode,
      comparatorScore: score,
      forceComparatorError: params.forceError === "true",
    }
  );

  return (
    <>
      <Header activeExchange={exchange} connections={connections} />
      <div className="pro-layout">
        <MarketsTable
          markets={markets}
          activeCategory={category}
          activeExchange={exchange}
        />
        <EdgeSidebar payload={edgeData} />
      </div>
    </>
  );
}
