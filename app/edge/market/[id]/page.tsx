import { notFound } from "next/navigation";
import { Header } from "@/components/ui/header";
import { BacktestChat } from "@/components/ui/backtest-chat";
import { MarketNewsPanel } from "@/components/ui/market-news-panel";
import { MarketPricePanel } from "@/components/ui/market-price-panel";
import { getMarketDetail } from "@/modules/edge/market-detail";
import { formatPrice, formatVolume, getMarkets, type Market } from "@/modules/edge/markets";
import { getLivePolymarketEdgeMarkets } from "@/modules/edge/live-polymarket";
import { getCachedNews } from "@/modules/edge/news-cache";
import type { MarketNewsSuccessResponse } from "@/modules/edge/market-news";
import { getConnectionStatus } from "@/modules/ingestion/credentials";
import { resolveNewsCategoryConfig } from "@/modules/ingestion/news-config";
import { getPreferredAiProvider, hasAiProvider } from "@/modules/ingestion/perplexity";
import type { UserPosition, SentimentData } from "@/modules/edge/market-detail";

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

function MarketDetailsPanel({ market }: { market: Market }) {
  const spread = Math.abs(market.yesPrice - market.noPrice) * 100;

  return (
    <div className="market-details-panel">
      <h3>Market Details</h3>
      <div className="market-detail-row">
        <span className="market-detail-label">Ticker</span>
        <span className="market-detail-value">{market.ticker}</span>
      </div>
      <div className="market-detail-row">
        <span className="market-detail-label">Category</span>
        <span className="market-detail-value">{market.category}</span>
      </div>
      <div className="market-detail-row">
        <span className="market-detail-label">Yes / No</span>
        <span className="market-detail-value">
          {formatPrice(market.yesPrice)} / {formatPrice(market.noPrice)}
        </span>
      </div>
      <div className="market-detail-row">
        <span className="market-detail-label">Spread</span>
        <span className="market-detail-value">{spread.toFixed(1)}¢</span>
      </div>
      <div className="market-detail-row">
        <span className="market-detail-label">Volume</span>
        <span className="market-detail-value">{formatVolume(market.volume)}</span>
      </div>
      <div className="market-detail-row">
        <span className="market-detail-label">Expires</span>
        <span className="market-detail-value">{new Date(market.expiresAt).toLocaleString()}</span>
      </div>
    </div>
  );
}

function OutcomeSummaryPanel({ market }: { market: Market }) {
  const yes = market.yesPrice * 100;
  const no = market.noPrice * 100;
  const tilt = yes - no;
  const tiltDirection = tilt >= 0 ? "YES bias" : "NO bias";

  return (
    <div className="market-summary-card">
      <p className="market-summary-kicker">Outcome split</p>
      <div className="market-summary-grid">
        <div className="yes">
          <span>YES</span>
          <strong>{yes.toFixed(1)}%</strong>
        </div>
        <div className="no">
          <span>NO</span>
          <strong>{no.toFixed(1)}%</strong>
        </div>
      </div>
      <div className="market-summary-meta">
        <div>
          <span>Tilt</span>
          <strong className={tilt >= 0 ? "positive" : "negative"}>
            {tilt >= 0 ? "+" : ""}{tilt.toFixed(1)} pts
          </strong>
        </div>
        <div>
          <span>Signal</span>
          <strong>{tiltDirection}</strong>
        </div>
        <div>
          <span>Volume</span>
          <strong>{formatVolume(market.volume)}</strong>
        </div>
      </div>
    </div>
  );
}

function SimilarMarketsSection({
  market,
  markets,
}: {
  market: Market;
  markets: Market[];
}) {
  if (markets.length === 0) return null;

  return (
    <section className="similar-markets-section">
      <div className="similar-markets-head">
        <div>
          <p className="similar-markets-kicker">More in this category</p>
          <h2>Similar {market.category} markets</h2>
        </div>
      </div>

      <div className="similar-markets-grid">
        {markets.map((item) => (
          <a key={item.id} href={`/edge/market/${item.id}`} className="similar-market-card">
            <div className="similar-market-card-head">
              <span className={`exchange-tag ${item.exchange === "kalshi" ? "kalshi" : "poly"}`}>
                {item.exchange === "kalshi" ? "Kalshi" : "Polymarket"}
              </span>
              <span className="similar-market-expiry">
                {new Date(item.expiresAt).toLocaleDateString()}
              </span>
            </div>
            <p className="similar-market-title">{item.title}</p>
            <p className="similar-market-event">{item.event}</p>
            <div className="similar-market-prices">
              <span className="yes">YES {formatPrice(item.yesPrice)}</span>
              <span className="no">NO {formatPrice(item.noPrice)}</span>
            </div>
            <div className="similar-market-foot">
              <span>Vol {formatVolume(item.volume)}</span>
              <span>Open market</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

async function getSimilarMarketsForDetail(market: Market): Promise<Market[]> {
  if (market.exchange === "polymarket") {
    try {
      const live = await getLivePolymarketEdgeMarkets({
        limit: 120,
        category: market.category,
        sort: "volume_desc",
      });
      return live.filter((item) => item.id !== market.id).slice(0, 8);
    } catch {
      return getMarkets(market.exchange, market.category)
        .filter((item) => item.id !== market.id)
        .slice(0, 8);
    }
  }

  return getMarkets(market.exchange, market.category)
    .filter((item) => item.id !== market.id)
    .slice(0, 8);
}

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, connections] = await Promise.all([
    getMarketDetail(id),
    getConnectionStatus(),
  ]);

  if (!detail) {
    notFound();
  }

  const { market, positions, sentiment, priceHistory } = detail;
  const similarMarkets = await getSimilarMarketsForDetail(market);
  const { categoryKey, config } = resolveNewsCategoryConfig(market.category);
  const preferredProvider = getPreferredAiProvider();
  const sourceProvider: "perplexity" | "openrouter" | "none" = preferredProvider ?? "none";
  const sourcePolicy = {
    provider: sourceProvider,
    categoryKey,
    domains: config.domains,
  };

  const initialNewsData: MarketNewsSuccessResponse | null = !hasAiProvider()
    ? {
        ok: true,
        state: "needs_setup",
        articles: [],
        pulledAt: null,
        expiresAt: null,
        ttlMinutes: null,
        sourcePolicy,
        message: "News is not configured. Add PERPLEXITY_API_KEY or OPENROUTER_API_KEY in environment settings.",
      }
    : (() => {
        const cached = getCachedNews(market.id);
        if (!cached) return null;

        return {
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
      })();

  return (
    <>
      <Header activeView="edge" activeExchange={market.exchange} connections={connections} />
      <div className="detail-layout">
        <div className="detail-main">
          <BackLink />

          <div className="market-top-grid">
            <div className="market-hero-card">
              <p className="market-hero-kicker">Prediction Market</p>
              <h1 className="market-headline">{market.title}</h1>
              <div className="market-hero-chips">
                <span className={`exchange-tag ${market.exchange === "kalshi" ? "kalshi" : "poly"}`}>
                  {market.exchange === "kalshi" ? "Kalshi" : "Polymarket"}
                </span>
                <span className="market-chip">{market.event}</span>
                <span className="market-chip">{market.category}</span>
                <span className="market-chip">Expires {new Date(market.expiresAt).toLocaleDateString()}</span>
              </div>
              <div className="market-hero-meta">
                <div>
                  <span>Current YES</span>
                  <strong>{formatPrice(market.yesPrice)}</strong>
                </div>
                <div>
                  <span>Current NO</span>
                  <strong>{formatPrice(market.noPrice)}</strong>
                </div>
                <div>
                  <span>Total Volume</span>
                  <strong>{formatVolume(market.volume)}</strong>
                </div>
              </div>
              {market.externalUrl && (
                <a href={market.externalUrl} target="_blank" rel="noreferrer" className="market-source-link">
                  View resolution source
                </a>
              )}
            </div>

            <OutcomeSummaryPanel market={market} />
          </div>

          <MarketPricePanel market={market} priceHistory={priceHistory} />

          <div className="positions-section">
            <h2>Your execution</h2>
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

          <SimilarMarketsSection market={market} markets={similarMarkets} />
        </div>

        <aside className="detail-sidebar">
          <MarketDetailsPanel market={market} />
          <SentimentPanel sentiment={sentiment} />
          <MarketNewsPanel marketId={market.id} initialData={initialNewsData} />
          <BacktestChat
            market={{
              id: market.id,
              title: market.title,
              category: market.category,
              yesPrice: market.yesPrice,
              noPrice: market.noPrice,
              volume: market.volume,
              expiresAt: market.expiresAt,
            }}
          />
        </aside>
      </div>
    </>
  );
}
