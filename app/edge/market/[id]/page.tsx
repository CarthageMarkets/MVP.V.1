import { notFound } from "next/navigation";
import { Header } from "@/components/ui/header";
import { getMarketDetail } from "@/modules/edge/market-detail";
import { formatPrice, formatVolume } from "@/modules/edge/markets";
import { getConnectionStatus } from "@/modules/ingestion/credentials";
import type { UserPosition, SentimentData, NewsArticle, PricePoint } from "@/modules/edge/market-detail";

function BackLink() {
  return (
    <a href="/edge" className="back-link">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="15 18 9 12 15 6" />
      </svg>
      Back to Markets
    </a>
  );
}

function PriceChart({ priceHistory }: { priceHistory: PricePoint[] }) {
  const maxPrice = Math.max(...priceHistory.map((p) => p.yesPrice));
  const minPrice = Math.min(...priceHistory.map((p) => p.yesPrice));
  const range = maxPrice - minPrice || 0.01;

  return (
    <div className="chart-area">
      <div className="chart-header">
        <span className="chart-title">Price History</span>
        <div className="chart-timeframes">
          <span className="chart-tf-btn">1W</span>
          <span className="chart-tf-btn active">1M</span>
          <span className="chart-tf-btn">3M</span>
          <span className="chart-tf-btn">ALL</span>
        </div>
      </div>
      <div className="chart-bars">
        {priceHistory.map((point) => {
          const height = ((point.yesPrice - minPrice) / range) * 100;
          const dateLabel = point.timestamp.slice(5);
          return (
            <div key={point.timestamp} className="chart-bar-col">
              <span className="chart-bar-price">{(point.yesPrice * 100).toFixed(0)}¢</span>
              <div
                className="chart-bar"
                style={{ height: `${Math.max(height, 5)}%` }}
                title={`${point.timestamp}: ${formatPrice(point.yesPrice)} | Vol: ${formatVolume(point.volume)}`}
              />
              <span className="chart-bar-label">{dateLabel}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PositionCard({ position, exchange }: { position: UserPosition | null; exchange: string }) {
  if (!position) {
    return (
      <div className="position-empty">
        <span style={{ fontSize: 20 }}>-</span>
        <span>No position on {exchange}</span>
      </div>
    );
  }

  return (
    <div className="position-card">
      <div className="position-card-header">
        <span className={`position-card-exchange ${position.exchange === "kalshi" ? "price-yes" : ""}`}
          style={{ color: position.exchange === "kalshi" ? "var(--kalshi-accent)" : "var(--poly-accent)" }}>
          {position.exchange === "kalshi" ? "Kalshi" : "Polymarket"}
        </span>
        <span className={`position-card-side ${position.side}`}>{position.side}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Contracts</span>
        <span className="stat-value">{position.contracts}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Avg Price</span>
        <span className="stat-value">{formatPrice(position.avgPrice)}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Current Price</span>
        <span className="stat-value">{formatPrice(position.currentPrice)}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Invested</span>
        <span className="stat-value">${position.invested.toFixed(0)}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Current Value</span>
        <span className="stat-value">${position.currentValue.toFixed(0)}</span>
      </div>
      <div className="stat-row" style={{ borderTop: "1px solid var(--border)", paddingTop: 8, marginTop: 4 }}>
        <span className="stat-label">P&L</span>
        <span className={`stat-value ${position.pnl >= 0 ? "positive" : "negative"}`}>
          {position.pnl >= 0 ? "+" : ""}${position.pnl.toFixed(2)} ({position.pnlPercent.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
}

function SentimentPanel({ sentiment }: { sentiment: SentimentData }) {
  const badgeClass =
    sentiment.label === "Bullish" ? "bullish" : sentiment.label === "Bearish" ? "bearish" : "neutral-sent";

  return (
    <div className="sentiment-section">
      <h3>Market Sentiment</h3>
      <div className="sentiment-score">
        <span className={`sentiment-badge ${badgeClass}`}>{sentiment.label}</span>
        <span className="sentiment-confidence">
          {(sentiment.confidence * 100).toFixed(0)}% confidence
        </span>
      </div>
      <div className="sentiment-sources">
        {sentiment.sources.map((src) => {
          const absScore = Math.abs(src.score);
          const widthPct = absScore * 50;
          return (
            <div key={src.source} className="sentiment-source-row">
              <span className="sentiment-source-name">{src.source}</span>
              <div className="sentiment-source-bar">
                <div
                  className={`sentiment-source-fill ${src.score >= 0 ? "positive" : "negative"}`}
                  style={{
                    width: `${widthPct}%`,
                    ...(src.score >= 0 ? { left: "50%" } : { right: "50%" }),
                  }}
                />
              </div>
              <span className="sentiment-source-value">
                {src.score >= 0 ? "+" : ""}{src.score.toFixed(2)}
              </span>
              <span className="sentiment-source-samples">
                {src.sampleSize >= 1000 ? `${(src.sampleSize / 1000).toFixed(1)}K` : src.sampleSize}
              </span>
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>
        Updated {new Date(sentiment.updatedAt).toLocaleTimeString()}
      </p>
    </div>
  );
}

function NewsPanel({ news }: { news: NewsArticle[] }) {
  function timeAgo(publishedAt: string): string {
    const diff = Date.now() - new Date(publishedAt).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return "< 1h ago";
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  return (
    <div className="news-section">
      <h3>Related News</h3>
      <div className="news-list">
        {news.map((article) => (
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
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, connections] = await Promise.all([
    Promise.resolve(getMarketDetail(id)),
    getConnectionStatus(),
  ]);

  if (!detail) {
    notFound();
  }

  const { market, positions, sentiment, news, priceHistory } = detail;

  return (
    <>
      <Header activeExchange={market.exchange} connections={connections} />
      <div className="detail-layout">
        <div className="detail-main">
          <BackLink />

          <div className="detail-hero">
            <h1>{market.title}</h1>
            <div className="detail-meta">
              <span className={`exchange-tag ${market.exchange === "kalshi" ? "kalshi" : "poly"}`}>
                {market.exchange === "kalshi" ? "Kalshi" : "Polymarket"}
              </span>
              <span>{market.event}</span>
              <span>{market.category}</span>
              <span>Vol: {formatVolume(market.volume)}</span>
              <span>Expires: {new Date(market.expiresAt).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="price-header">
            <div className="price-block">
              <span className="price-block-label">Yes</span>
              <span className="price-block-value yes">{formatPrice(market.yesPrice)}</span>
            </div>
            <div className="price-block">
              <span className="price-block-label">No</span>
              <span className="price-block-value no">{formatPrice(market.noPrice)}</span>
            </div>
          </div>

          <PriceChart priceHistory={priceHistory} />

          <div className="positions-section">
            <h2>Your Positions</h2>
            <div className="positions-grid">
              <PositionCard position={positions.kalshi} exchange="Kalshi" />
              <PositionCard position={positions.polymarket} exchange="Polymarket" />
            </div>
            {(positions.totalInvested > 0) && (
              <div className="position-total">
                <div>
                  <span className="position-total-label">Total Invested</span>
                </div>
                <div style={{ display: "flex", gap: 24 }}>
                  <span className="position-total-value">${positions.totalInvested.toFixed(0)}</span>
                  <span className={`position-total-value ${positions.totalPnl >= 0 ? "positive" : "negative"}`}
                    style={{ color: positions.totalPnl >= 0 ? "var(--good)" : "var(--red)" }}>
                    {positions.totalPnl >= 0 ? "+" : ""}${positions.totalPnl.toFixed(2)} P&L
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="detail-sidebar">
          <SentimentPanel sentiment={sentiment} />
          <NewsPanel news={news} />
        </aside>
      </div>
    </>
  );
}
