"use client";

import { useState } from "react";
import type {
  MarketNewsErrorResponse,
  MarketNewsSuccessResponse,
} from "@/modules/edge/market-news";
import type { NewsArticle } from "@/modules/edge/market-detail";

type MarketNewsPanelProps = {
  marketId: string;
  initialData: MarketNewsSuccessResponse | null;
};

function formatTimestamp(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  return date.toLocaleString();
}

function timeAgo(publishedAt: string): string {
  const ms = Date.now() - new Date(publishedAt).getTime();
  if (!Number.isFinite(ms)) return "";

  const minutes = Math.floor(ms / (1000 * 60));
  if (minutes < 60) {
    return minutes <= 1 ? "< 1m ago" : `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function articleTimeValue(article: NewsArticle): number {
  const value = new Date(article.publishedAt).getTime();
  return Number.isFinite(value) ? value : 0;
}

function pickSourceDiverse(articles: NewsArticle[], limit = 4, excludeIds: Set<string> = new Set()): NewsArticle[] {
  const seenSources = new Set<string>();
  const picked: NewsArticle[] = [];

  for (const article of articles) {
    if (picked.length >= limit) break;
    if (excludeIds.has(article.id)) continue;

    const sourceKey = article.source.toLowerCase().trim();
    if (!sourceKey || seenSources.has(sourceKey)) continue;

    seenSources.add(sourceKey);
    picked.push(article);
  }

  if (picked.length < limit) {
    for (const article of articles) {
      if (picked.length >= limit) break;
      if (excludeIds.has(article.id)) continue;
      if (picked.some((item) => item.id === article.id)) continue;
      picked.push(article);
    }
  }

  return picked;
}

function snippetPreview(text: string, maxLength = 180): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}...`;
}

export function MarketNewsPanel({ marketId, initialData }: MarketNewsPanelProps) {
  const [data, setData] = useState<MarketNewsSuccessResponse | null>(initialData);
  const [error, setError] = useState<MarketNewsErrorResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedById, setExpandedById] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<"related" | "recent">("related");

  async function loadNews(force: boolean) {
    setIsLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        marketId,
        force: force ? "1" : "0",
      });
      const response = await fetch(`/api/edge/market-news?${query.toString()}`, {
        method: "GET",
      });

      const payload = (await response.json()) as MarketNewsSuccessResponse | MarketNewsErrorResponse;

      if (!response.ok || !payload || !payload.ok) {
        setError(
          payload && !payload.ok
            ? payload
            : {
                ok: false,
                code: "UPSTREAM_ERROR",
                message: "Unable to load market news.",
                next: "Retry in a minute.",
              }
        );
        return;
      }

      setData(payload);
    } catch {
      setError({
        ok: false,
        code: "UPSTREAM_ERROR",
        message: "Unable to load market news.",
        next: "Check your connection and try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const hasArticles = Boolean(data && data.articles.length > 0);
  const setupRequired = data?.state === "needs_setup";
  const topRelevant = data ? pickSourceDiverse(data.articles, 6) : [];
  const topRecent = data
    ? pickSourceDiverse(
        [...data.articles].sort((a, b) => articleTimeValue(b) - articleTimeValue(a)),
        6
      )
    : [];
  const visibleArticles = viewMode === "recent" ? topRecent : topRelevant;

  function normalizeArticleUrl(rawUrl: string): string | null {
    const value = rawUrl.trim();
    if (!value || value === "#") return null;
    if (value.startsWith("http://") || value.startsWith("https://")) return value;
    if (value.startsWith("//")) return `https:${value}`;
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(value)) return `https://${value}`;
    return null;
  }

  function toggleExpanded(articleId: string): void {
    setExpandedById((prev) => ({
      ...prev,
      [articleId]: !prev[articleId],
    }));
  }

  function renderArticle(article: NewsArticle, badge: string) {
    const expanded = Boolean(expandedById[article.id]);
    const snippet = expanded ? article.snippet : snippetPreview(article.snippet);
    const hasLongSnippet = article.snippet.length > 180;
    const articleUrl = normalizeArticleUrl(article.url);
    const hasLink = Boolean(articleUrl);

    return (
      <div key={article.id} className="news-item">
        <div className="news-item-header">
          <span className="news-source">
            <span className={`news-sentiment-dot ${article.sentiment}`} />
            {article.source}
          </span>
          <span className="news-time">{timeAgo(article.publishedAt)}</span>
        </div>
        <p className="news-rank-chip">{badge}</p>
        {hasLink ? (
          <a href={articleUrl!} target="_blank" rel="noreferrer" className="news-title-link">
            {article.title}
          </a>
        ) : (
          <p className="news-title">{article.title}</p>
        )}
        <p className="news-snippet">{snippet}</p>
        <div className="news-item-actions">
          {hasLongSnippet && (
            <button type="button" className="news-inline-action" onClick={() => toggleExpanded(article.id)}>
              {expanded ? "Read less" : "Read more"}
            </button>
          )}
          {hasLink && (
            <a href={articleUrl!} target="_blank" rel="noreferrer" className="news-link">
              Open source
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="news-section">
      <div className="news-header-row">
        <h3>Related News</h3>
        {!setupRequired && (
          <button
            type="button"
            className="news-refresh"
            disabled={isLoading}
            onClick={() => loadNews(Boolean(data))}
          >
            {isLoading ? "Loading..." : data ? "Refresh news" : "Load latest news"}
          </button>
        )}
      </div>

      {setupRequired && (
        <div className="news-empty-state">
          <p className="news-empty-title">News is not configured</p>
          <p className="news-empty-body">Add `PERPLEXITY_API_KEY` or `OPENROUTER_API_KEY` in environment settings.</p>
        </div>
      )}

      {error && (
        <div className="news-error-state">
          <p className="news-empty-title">{error.message}</p>
          <p className="news-empty-body">{error.next}</p>
          <button type="button" className="news-refresh" onClick={() => loadNews(false)}>
            Retry
          </button>
        </div>
      )}

      {data && !setupRequired && !error && (
        <>
          <p className="news-meta">
            Pulled at {formatTimestamp(data.pulledAt)}
            {data.expiresAt ? ` • Expires ${formatTimestamp(data.expiresAt)}` : ""}
          </p>
          <p className="news-policy">
            Source policy: {data.sourcePolicy.domains.join(", ")}
          </p>
          <div className="news-toggle-row">
            <button
              type="button"
              className={`news-toggle ${viewMode === "related" ? "active" : ""}`}
              onClick={() => setViewMode("related")}
            >
              Related news
            </button>
            <button
              type="button"
              className={`news-toggle ${viewMode === "recent" ? "active" : ""}`}
              disabled={isLoading}
              onClick={() => {
                setViewMode("recent");
                void loadNews(true);
              }}
            >
              Recent news
            </button>
          </div>
          {data.message && <p className="news-empty-body">{data.message}</p>}
        </>
      )}

      {!setupRequired && !error && data && !hasArticles && (
        <div className="news-empty-state">
          <p className="news-empty-title">No recent articles yet</p>
          <p className="news-empty-body">Try refreshing in a few minutes.</p>
        </div>
      )}

      {!setupRequired && !error && data && hasArticles && (
        <div className="news-list">
          <div className="news-group">
            <p className="news-group-title">{viewMode === "recent" ? "Top recent" : "Top relevant"}</p>
            {visibleArticles.map((article) =>
              renderArticle(article, viewMode === "recent" ? "Top recent" : "Top relevant")
            )}
          </div>
        </div>
      )}

      {!data && !setupRequired && !error && !isLoading && (
        <div className="news-empty-state">
          <p className="news-empty-title">Load latest news</p>
          <p className="news-empty-body">Fetch the latest headlines for this market on demand.</p>
        </div>
      )}
    </div>
  );
}
