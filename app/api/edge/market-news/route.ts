import { NextResponse } from "next/server";
import { resolveMarket, type NewsArticle } from "@/modules/edge/market-detail";
import {
  getCachedNews,
  getCachedNewsIncludingStale,
  setCachedNews,
} from "@/modules/edge/news-cache";
import type {
  MarketNewsApiResponse,
  MarketNewsErrorResponse,
  MarketNewsSuccessResponse,
} from "@/modules/edge/market-news";
import {
  fetchMarketNews,
  type FetchMarketNewsResult,
  getPreferredAiProvider,
  hasAiProvider,
} from "@/modules/ingestion/perplexity";
import { marketNewsPrompt } from "@/modules/ingestion/prompts";
import { resolveNewsCategoryConfig } from "@/modules/ingestion/news-config";

function jsonResponse(payload: MarketNewsApiResponse, status = 200) {
  return NextResponse.json(payload, { status });
}

function parseForce(value: string | null): boolean {
  return value === "1" || value === "true";
}

function normalizeArticles(marketId: string, result: FetchMarketNewsResult): NewsArticle[] {
  const pulledAtMs = Date.parse(result.pulledAt);
  const safePulledAtMs = Number.isFinite(pulledAtMs) ? pulledAtMs : Date.now();
  const normalizedPulledAt = Number.isFinite(pulledAtMs)
    ? new Date(pulledAtMs).toISOString()
    : new Date().toISOString();

  return result.articles.map((article, index) => ({
    id: `${marketId}-${safePulledAtMs}-${index}`,
    title: article.title,
    source: article.source,
    url: article.url,
    publishedAt: article.publishedAt || normalizedPulledAt,
    sentiment: article.sentiment,
    snippet: article.snippet,
  }));
}

function errorResponse(
  code: MarketNewsErrorResponse["code"],
  message: string,
  next: string,
  status: number
) {
  return jsonResponse(
    {
      ok: false,
      code,
      message,
      next,
    },
    status
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const marketId = url.searchParams.get("marketId")?.trim();

  if (!marketId) {
    return errorResponse(
      "INVALID_QUERY",
      "marketId query parameter is required.",
      "Provide a valid market id and retry.",
      400
    );
  }

  const force = parseForce(url.searchParams.get("force"));
  const market = await resolveMarket(marketId);

  if (!market) {
    return errorResponse(
      "NOT_FOUND",
      `Market "${marketId}" was not found.`,
      "Choose an existing market id and retry.",
      404
    );
  }

  const { categoryKey, config } = resolveNewsCategoryConfig(market.category);
  const preferredProvider = getPreferredAiProvider();
  const sourceProvider: "perplexity" | "openrouter" | "none" = preferredProvider ?? "none";
  const sourcePolicy = {
    provider: sourceProvider,
    categoryKey,
    domains: config.domains,
  };

  if (!hasAiProvider()) {
    const payload: MarketNewsSuccessResponse = {
      ok: true,
      state: "needs_setup",
      articles: [],
      pulledAt: null,
      expiresAt: null,
      ttlMinutes: null,
      sourcePolicy,
      message: "News is not configured. Add PERPLEXITY_API_KEY or OPENROUTER_API_KEY in environment settings.",
    };
    return jsonResponse(payload);
  }

  const cached = !force ? getCachedNews(market.id) : null;

  if (cached) {
    const payload: MarketNewsSuccessResponse = {
      ok: true,
      state: "cached",
      articles: cached.articles,
      pulledAt: cached.pulledAt,
      expiresAt: cached.expiresAt,
      ttlMinutes: config.cacheTtlMinutes,
      sourcePolicy: {
        ...sourcePolicy,
        provider: cached.provider,
      },
    };

    return jsonResponse(payload);
  }

  try {
    const prompt = marketNewsPrompt(market.title, market.category);
    const result = await fetchMarketNews(market.title, market.category, prompt, {
      domains: config.domains,
      systemPromptOverride: config.systemPrompt,
    });

    const articles = normalizeArticles(market.id, result);
    const entry = setCachedNews({
      marketId: market.id,
      categoryKey,
      provider: result.provider,
      articles,
      pulledAt: result.pulledAt,
      ttlMinutes: config.cacheTtlMinutes,
    });

    const payload: MarketNewsSuccessResponse = {
      ok: true,
      state: "fresh",
      articles: entry.articles,
      pulledAt: entry.pulledAt,
      expiresAt: entry.expiresAt,
      ttlMinutes: config.cacheTtlMinutes,
      sourcePolicy: {
        ...sourcePolicy,
        provider: result.provider,
      },
    };

    return jsonResponse(payload);
  } catch {
    const stale = getCachedNewsIncludingStale(market.id);

    if (stale) {
      const payload: MarketNewsSuccessResponse = {
        ok: true,
        state: "stale_fallback",
        articles: stale.articles,
        pulledAt: stale.pulledAt,
        expiresAt: stale.expiresAt,
        ttlMinutes: config.cacheTtlMinutes,
        sourcePolicy: {
          ...sourcePolicy,
          provider: stale.provider,
        },
        message: "Unable to pull fresh headlines right now. Showing the most recent cached update.",
      };

      return jsonResponse(payload);
    }

    return errorResponse(
      "UPSTREAM_ERROR",
      "Unable to fetch market news right now.",
      "Retry in a minute or check your AI provider API key configuration.",
      502
    );
  }
}
