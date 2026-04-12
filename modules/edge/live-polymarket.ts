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
  category?: string | null;
  eventSlug?: string | null;
  events?: Array<{ slug?: string; title?: string }>;
  endDate?: string;
  endDateIso?: string;
  outcomePrices?: string | string[];
  outcomes?: string | string[];
  volume?: string | number;
  volume24hr?: string | number;
  active?: boolean;
  closed?: boolean;
};

function inferCategory(text: string): MarketCategory {
  const value = text.toLowerCase();
  if (value.includes("bitcoin") || value.includes("eth") || value.includes("crypto")) return "Crypto";
  if (value.includes("nba") || value.includes("nfl") || value.includes("soccer") || value.includes("mlb")) return "Sports";
  if (value.includes("climate") || value.includes("temperature")) return "Climate";
  if (value.includes("ai") || value.includes("tech") || value.includes("openai")) return "Tech";
  if (value.includes("fed") || value.includes("rate") || value.includes("inflation") || value.includes("gdp")) return "Economics";
  if (value.includes("war") || value.includes("ukraine") || value.includes("china") || value.includes("taiwan")) return "Geopolitics";
  return "Politics";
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

export function mapDashboardPolymarketToEdgeMarket(market: GammaMarket): Market {
  const outcomes = parseStringArray(market.outcomes);
  const prices = parseNumberArray(market.outcomePrices);
  const yesPrice = pickOutcomePrice(outcomes, prices, "Yes") ?? 0.5;
  const noPrice = pickOutcomePrice(outcomes, prices, "No") ?? 1 - yesPrice;
  const eventSlug = market.eventSlug ?? market.events?.[0]?.slug ?? "";
  const eventTitle = market.events?.[0]?.title ?? (eventSlug || "Polymarket Event");
  const classificationText = `${market.question ?? ""} ${eventTitle}`;

  return {
    id: `poly-${String(market.id ?? "unknown")}`,
    ticker: market.slug || String(market.id ?? "unknown"),
    title: market.question ?? "Untitled Market",
    event: eventTitle,
    category: inferCategory(`${classificationText} ${market.category ?? ""}`),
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
    query?: string | null;
  } = {}
): Promise<Market[]> {
  const limit = options.limit ?? 80;
  const queryText = (options.query ?? "").trim().toLowerCase();
  const minVolume = options.minVolume ?? 0;
  const sort = options.sort ?? "volume_desc";
  const url = new URL("https://gamma-api.polymarket.com/markets");
  url.searchParams.set("active", "true");
  url.searchParams.set("closed", "false");
  url.searchParams.set("order", "volume24hr");
  url.searchParams.set("ascending", "false");
  url.searchParams.set("limit", String(limit));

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
    .map(mapDashboardPolymarketToEdgeMarket)
    .filter((item) => item.status === "open")
    .filter((item) => item.volume >= minVolume);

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
