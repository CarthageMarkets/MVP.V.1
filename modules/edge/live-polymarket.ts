import {
  type Market,
  type MarketCategory,
  type MarketSort,
  sortMarkets,
} from "@/modules/edge/markets";

type GammaMarket = {
  id?: string | number;
  slug?: string;
  question?: string;
  conditionId?: string;
  condition_id?: string;
  category?: string | null;
  eventSlug?: string | null;
  events?: Array<{ slug?: string; title?: string }>;
  tags?: Array<{ slug?: string; label?: string }>;
  endDate?: string;
  endDateIso?: string;
  outcomePrices?: string | string[];
  outcomes?: string | string[];
  volume?: string | number;
  volume24hr?: string | number;
  active?: boolean;
  closed?: boolean;
};

function categoryFromTagValue(source: string | null | undefined): MarketCategory | null {
  if (!source) return null;
  const value = source
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (!value) return null;

  if (/(^| )(crypto|bitcoin|ethereum|defi|solana|token|blockchain)( |$)/.test(value)) return "Crypto";
  if (/(^| )(sport|sports|soccer|football|fifa|nba|nfl|mlb|nhl|tennis|golf|ufc|mma|boxing)( |$)/.test(value)) return "Sports";
  if (/(^| )(climate|weather|temperature|carbon|emission|warming|hurricane|wildfire)( |$)/.test(value)) return "Climate";
  if (/(^| )(tech|technology|ai|science|biotech|semiconductor|chip|software)( |$)/.test(value)) return "Tech";
  if (/(^| )(economics|economy|economic|finance|financial|business|macro|macroeconomics|inflation|fed|gdp)( |$)/.test(value)) return "Economics";
  if (/(^| )(geopolitics|world|international|war|conflict|ukraine|russia|china|taiwan|israel|iran|nato)( |$)/.test(value)) return "Geopolitics";
  if (/(^| )(politics|political|election|elections|government|policy|president|senate|congress)( |$)/.test(value)) return "Politics";

  return null;
}

function categoryFromTags(tags: Array<{ slug?: string; label?: string }> | null | undefined): MarketCategory | null {
  if (!Array.isArray(tags) || tags.length === 0) {
    return null;
  }

  for (const tag of tags) {
    const fromSlug = categoryFromTagValue(tag.slug);
    if (fromSlug) return fromSlug;

    const fromLabel = categoryFromTagValue(tag.label);
    if (fromLabel) return fromLabel;
  }

  return null;
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    } catch {
      return [];
    }
  }
  return [];
}

function parseNumberArray(value: unknown): number[] {
  return parseStringArray(value)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item));
}

function pickOutcomePrice(
  outcomes: string[],
  prices: number[],
  outcome: "Yes" | "No"
): number | null {
  const index = outcomes.findIndex((item) => item.toLowerCase() === outcome.toLowerCase());
  if (index < 0) return null;
  const price = prices[index];
  return Number.isFinite(price) ? price : null;
}

function toFiniteNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeConditionId(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  return normalized ? normalized : null;
}

function conditionIdFromMarket(market: GammaMarket): string | null {
  return normalizeConditionId(String(market.conditionId ?? market.condition_id ?? ""));
}

export function mapDashboardPolymarketToEdgeMarket(market: GammaMarket): Market | null {
  const outcomes = parseStringArray(market.outcomes);
  const prices = parseNumberArray(market.outcomePrices);
  const yesPrice = pickOutcomePrice(outcomes, prices, "Yes") ?? 0.5;
  const noPrice = pickOutcomePrice(outcomes, prices, "No") ?? 1 - yesPrice;
  const eventSlug = market.eventSlug ?? market.events?.[0]?.slug ?? "";
  const eventTitle = market.events?.[0]?.title ?? (eventSlug || "Polymarket Event");
  const mappedTagCategory = categoryFromTags(market.tags);
  if (!mappedTagCategory) {
    return null;
  }

  return {
    id: `poly-${String(market.id ?? "unknown")}`,
    ticker: market.slug || String(market.id ?? "unknown"),
    title: market.question ?? "Untitled Market",
    event: eventTitle,
    category: mappedTagCategory,
    exchange: "polymarket",
    yesPrice,
    noPrice,
    volume: toFiniteNumber(market.volume || market.volume24hr),
    status: market.closed ? "closed" : market.active ? "open" : "closed",
    expiresAt: market.endDateIso || market.endDate || new Date().toISOString(),
    externalUrl: eventSlug
      ? `https://polymarket.com/event/${eventSlug}`
      : "https://polymarket.com",
    live: true,
  };
}

export async function getLivePolymarketEdgeMarkets(
  options: {
    limit?: number;
    category?: MarketCategory | null;
    sort?: MarketSort;
    minVolume?: number;
    maxVolume?: number | null;
    query?: string | null;
  } = {}
): Promise<Market[]> {
  const limit = options.limit ?? 80;
  const queryText = (options.query ?? "").trim().toLowerCase();
  const minVolume = options.minVolume ?? 0;
  const maxVolume = options.maxVolume ?? null;
  const sort = options.sort ?? "volume_desc";
  const url = new URL("https://gamma-api.polymarket.com/markets");
  url.searchParams.set("active", "true");
  url.searchParams.set("closed", "false");
  url.searchParams.set("order", "volume24hr");
  url.searchParams.set("ascending", "false");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("include_tag", "true");

  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Polymarket edge fetch failed: ${response.status}`);
  }

  const source = (await response.json()) as GammaMarket[];
  if (!Array.isArray(source)) {
    throw new Error("Unexpected Polymarket edge response shape");
  }

  let mapped = source
    .map((market) => mapDashboardPolymarketToEdgeMarket(market))
    .filter((item): item is Market => Boolean(item))
    .filter((item) => item.status === "open")
    .filter((item) => item.volume >= minVolume);

  if (maxVolume !== null) {
    mapped = mapped.filter((item) => item.volume <= maxVolume);
  }

  if (queryText) {
    mapped = mapped.filter((item) => {
      const text = `${item.title} ${item.event} ${item.ticker}`.toLowerCase();
      return text.includes(queryText);
    });
  }

  if (options.category) {
    mapped = mapped.filter((item) => item.category === options.category);
  }

  return sortMarkets(mapped, sort);
}

export async function getPolymarketCategoryByConditionIds(
  conditionIds: string[]
): Promise<Map<string, MarketCategory>> {
  const unique = Array.from(
    new Set(
      conditionIds
        .map((conditionId) => normalizeConditionId(conditionId))
        .filter((conditionId): conditionId is string => Boolean(conditionId))
    )
  );
  const categoryByCondition = new Map<string, MarketCategory>();

  if (unique.length === 0) {
    return categoryByCondition;
  }

  const batchSize = 25;

  for (let index = 0; index < unique.length; index += batchSize) {
    const batch = unique.slice(index, index + batchSize);
    const url = new URL("https://gamma-api.polymarket.com/markets");
    url.searchParams.set("include_tag", "true");
    for (const conditionId of batch) {
      url.searchParams.append("condition_ids", conditionId);
    }

    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Polymarket condition category fetch failed: ${response.status}`);
    }

    const source = (await response.json()) as GammaMarket[];
    if (!Array.isArray(source)) {
      throw new Error("Unexpected Polymarket condition category response shape");
    }

    for (const market of source) {
      const conditionId = conditionIdFromMarket(market);
      if (!conditionId) continue;

      const category = categoryFromTags(market.tags);
      if (category) {
        categoryByCondition.set(conditionId, category);
      }
    }
  }

  return categoryByCondition;
}
