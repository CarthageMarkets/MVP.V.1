import type { NewsArticle } from "@/modules/edge/market-detail";
import type { NewsCategoryKey } from "@/modules/ingestion/news-config";
import type { AiProvider } from "@/modules/ingestion/perplexity";

export type CachedMarketNews = {
  marketId: string;
  categoryKey: NewsCategoryKey;
  provider: AiProvider;
  articles: NewsArticle[];
  pulledAt: string;
  expiresAt: string;
};

const marketNewsCache = new Map<string, CachedMarketNews>();

function isFresh(entry: CachedMarketNews, now = Date.now()): boolean {
  const expiresAt = new Date(entry.expiresAt).getTime();
  return Number.isFinite(expiresAt) && expiresAt > now;
}

export function getCachedNews(marketId: string): CachedMarketNews | null {
  const entry = marketNewsCache.get(marketId);
  if (!entry) {
    return null;
  }

  return isFresh(entry) ? entry : null;
}

export function getCachedNewsIncludingStale(marketId: string): CachedMarketNews | null {
  return marketNewsCache.get(marketId) ?? null;
}

export function setCachedNews(input: {
  marketId: string;
  categoryKey: NewsCategoryKey;
  provider: AiProvider;
  articles: NewsArticle[];
  pulledAt?: string;
  ttlMinutes: number;
}): CachedMarketNews {
  const pulledAt = input.pulledAt ?? new Date().toISOString();
  const pulledAtMs = new Date(pulledAt).getTime();
  const safePulledAtMs = Number.isFinite(pulledAtMs) ? pulledAtMs : Date.now();
  const ttlMs = Math.max(1, input.ttlMinutes) * 60 * 1000;

  const entry: CachedMarketNews = {
    marketId: input.marketId,
    categoryKey: input.categoryKey,
    provider: input.provider,
    articles: input.articles,
    pulledAt: new Date(safePulledAtMs).toISOString(),
    expiresAt: new Date(safePulledAtMs + ttlMs).toISOString(),
  };

  marketNewsCache.set(input.marketId, entry);
  return entry;
}

export function invalidateMarketNews(marketId: string): void {
  marketNewsCache.delete(marketId);
}
