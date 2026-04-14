import type { NewsArticle } from "@/modules/edge/market-detail";
import type { NewsCategoryKey } from "@/modules/ingestion/news-config";

export type MarketNewsState = "fresh" | "cached" | "stale_fallback" | "needs_setup";

export type MarketNewsSourcePolicy = {
  provider: "perplexity" | "openrouter" | "none";
  categoryKey: NewsCategoryKey;
  domains: string[];
};

export type MarketNewsSuccessResponse = {
  ok: true;
  state: MarketNewsState;
  articles: NewsArticle[];
  pulledAt: string | null;
  expiresAt: string | null;
  ttlMinutes: number | null;
  sourcePolicy: MarketNewsSourcePolicy;
  message?: string;
};

export type MarketNewsErrorCode = "INVALID_QUERY" | "NOT_FOUND" | "UPSTREAM_ERROR";

export type MarketNewsErrorResponse = {
  ok: false;
  code: MarketNewsErrorCode;
  message: string;
  next: string;
};

export type MarketNewsApiResponse = MarketNewsSuccessResponse | MarketNewsErrorResponse;
