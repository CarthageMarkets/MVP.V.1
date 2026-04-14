"use client";

import { useState } from "react";
import type {
  MarketNewsErrorResponse,
  MarketNewsSuccessResponse,
} from "@/modules/edge/market-news";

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

export function MarketNewsPanel({ marketId, initialData }: MarketNewsPanelProps) {
  const [data, setData] = useState<MarketNewsSuccessResponse | null>(initialData);
  const [error, setError] = useState<MarketNewsErrorResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
          <p className="news-empty-body">Add `PERPLEXITY_API_KEY` in environment settings.</p>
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
          {data.articles.map((article) => (
            <div key={article.id} className="news-item">
              <div className="news-item-header">
                <span className="news-source">
                  <span className={`news-sentiment-dot ${article.sentiment}`} />
                  {article.source}
                </span>
                <span className="news-time">{timeAgo(article.publishedAt)}</span>
              </div>
              <p className="news-title">{article.title}</p>
              <p className="news-snippet">{article.snippet}</p>
              {article.url && article.url !== "#" && (
                <a href={article.url} target="_blank" rel="noreferrer" className="news-link">
                  Open source
                </a>
              )}
            </div>
          ))}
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
