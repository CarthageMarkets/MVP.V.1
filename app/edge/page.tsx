import { Header } from "@/components/ui/header";
import { MarketsTable } from "@/components/ui/markets-table";
import { EdgeSidebar } from "@/components/ui/edge-sidebar";
import { getEdgePayload } from "@/modules/edge/service";
import {
  getMarkets,
  sortMarkets,
  type Exchange,
  type MarketCategory,
  type MarketSort,
} from "@/modules/edge/markets";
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

function parseSort(value: string | undefined): MarketSort {
  const valid: MarketSort[] = [
    "volume_desc",
    "volume_asc",
    "end_soon",
    "end_late",
    "yes_desc",
    "yes_asc",
  ];
  if (value && valid.includes(value as MarketSort)) {
    return value as MarketSort;
  }
  return "volume_desc";
}

function parseMinVolume(value: string | undefined): number {
  const parsed = Number(value ?? "0");
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

function parseMaxVolume(value: string | undefined): number | null {
  if (!value || value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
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
  const sort = parseSort(typeof params.sort === "string" ? params.sort : undefined);
  const minVolume = parseMinVolume(typeof params.minVolume === "string" ? params.minVolume : undefined);
  const maxVolume = parseMaxVolume(typeof params.maxVolume === "string" ? params.maxVolume : undefined);
  const query = typeof params.q === "string" ? params.q : "";
  const gateClosed = params.gate === "closed";

  const connections = await getConnectionStatus();
  let markets = getMarkets(exchange, category ?? undefined);

  if (exchange === "polymarket") {
    try {
      markets = await getLivePolymarketEdgeMarkets({
        limit: 80,
        category,
        sort,
        minVolume,
        maxVolume,
        query,
      });
    } catch {
      markets = getMarkets(exchange, category ?? undefined);
    }
  }

  if (exchange !== "polymarket") {
    const normalizedQuery = query.trim().toLowerCase();
    markets = markets.filter((item) => item.volume >= minVolume);
    if (maxVolume !== null) {
      markets = markets.filter((item) => item.volume <= maxVolume);
    }
    if (normalizedQuery) {
      markets = markets.filter((item) => {
        const text = `${item.title} ${item.event} ${item.ticker}`.toLowerCase();
        return text.includes(normalizedQuery);
      });
    }
    markets = sortMarkets(markets, sort);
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
          activeSort={sort}
          minVolume={minVolume}
          maxVolume={maxVolume}
          query={query}
        />
        <EdgeSidebar payload={edgeData} />
      </div>
    </>
  );
}
