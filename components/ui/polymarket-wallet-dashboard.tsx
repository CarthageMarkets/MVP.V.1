"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { normalizeWalletAddress } from "@/modules/edge/contracts";
import { PnlChatPanel } from "@/components/ui/pnl-chat";
import type {
  ApiResponse,
  PolymarketWalletActivityPoint,
  PolymarketWalletCategoryBreakdown,
  PolymarketWalletCategoryPerformance,
  PolymarketWalletDashboardPayload,
  PolymarketWalletPosition,
  PolymarketWalletRecommendedMarket,
  PolymarketWalletTrade,
} from "@/modules/shared/types";

type PolymarketWalletDashboardProps = {
  initialWalletAddress: string;
};

function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
    minimumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  })}`;
}

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatPrice(value: number): string {
  return `${(value * 100).toFixed(1)}c`;
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatTimestamp(value: string | null): string {
  if (!value) return "No recent activity";
  return new Date(value).toLocaleString();
}

function formatShortDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function pnlClass(value: number): string {
  if (value > 0) return "positive";
  if (value < 0) return "negative";
  return "neutral";
}

function WalletStatCard({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: string;
  note: string;
  tone?: "neutral" | "positive" | "negative";
}) {
  return (
    <article className={`wallet-stat-card ${tone}`} data-testid={`summary-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <p className="wallet-stat-label">{label}</p>
      <p className="wallet-stat-value">{value}</p>
      <p className="wallet-stat-note">{note}</p>
    </article>
  );
}

function CategoryBreakdownCard({
  items,
}: {
  items: PolymarketWalletCategoryBreakdown[];
}) {
  return (
    <section className="wallet-panel wallet-breakdown-panel">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Category Mix</p>
          <h2>Where the wallet is leaning</h2>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="wallet-muted">No category data yet.</p>
      ) : (
        <div className="wallet-breakdown-list">
          {items.map((item) => (
            <div key={item.category} className="wallet-breakdown-row">
              <div>
                <p className="wallet-breakdown-category">{item.category}</p>
                <p className="wallet-breakdown-meta">
                  {item.positionCount} positions · {item.tradeCount} trades
                </p>
              </div>
              <div className="wallet-breakdown-values">
                <span>{formatCompactCurrency(item.notionalValue)}</span>
                <span className={pnlClass(item.totalPnl)}>{formatCurrency(item.totalPnl)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PositionsTable({
  positions,
}: {
  positions: PolymarketWalletPosition[];
}) {
  return (
    <section className="wallet-panel wallet-table-panel">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Open Book</p>
          <h2>Active positions</h2>
        </div>
      </div>
      {positions.length === 0 ? (
        <p className="wallet-muted">No open positions returned for this wallet.</p>
      ) : (
        <div className="wallet-table-wrap">
          <table className="wallet-table" data-testid="positions-table">
            <thead>
              <tr>
                <th>Market</th>
                <th>Outcome</th>
                <th>Category</th>
                <th>Size</th>
                <th>Mark</th>
                <th>Notional</th>
                <th>Cash P&amp;L</th>
                <th>Total P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => (
                <tr key={`${position.conditionId}-${position.outcome}`}>
                  <td>
                    <div className="wallet-market-cell">
                      <span className="wallet-market-title">{position.title}</span>
                      <span className="wallet-market-time">{formatTimestamp(position.updatedAt)}</span>
                    </div>
                  </td>
                  <td>{position.outcome}</td>
                  <td><span className="wallet-chip">{position.category}</span></td>
                  <td>{position.size.toLocaleString()}</td>
                  <td>{formatPrice(position.currentPrice)}</td>
                  <td>{formatCurrency(position.notionalValue)}</td>
                  <td className={pnlClass(position.cashPnl)}>{formatCurrency(position.cashPnl)}</td>
                  <td className={pnlClass(position.totalPnl)}>{formatCurrency(position.totalPnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TradesPanel({
  trades,
}: {
  trades: PolymarketWalletTrade[];
}) {
  return (
    <section className="wallet-panel wallet-trades-panel">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Tape</p>
          <h2>Recent trades</h2>
        </div>
      </div>
      {trades.length === 0 ? (
        <p className="wallet-muted">No recent trades returned for this wallet.</p>
      ) : (
        <div className="wallet-trade-list">
          {trades.slice(0, 10).map((trade) => (
            <article key={trade.id} className="wallet-trade-card" data-testid="recent-trade-row">
              <div className="wallet-trade-top">
                <div>
                  <p className="wallet-trade-title">{trade.title}</p>
                  <p className="wallet-trade-meta">{trade.category} · {trade.outcome}</p>
                </div>
                <span className={`wallet-side-chip ${trade.side === "BUY" ? "buy" : "sell"}`}>{trade.side}</span>
              </div>
              <div className="wallet-trade-bottom">
                <span>{trade.size.toLocaleString()} shares</span>
                <span>{formatPrice(trade.price)}</span>
                <span>{formatCurrency(trade.notionalValue)}</span>
                <span>{formatTimestamp(trade.timestamp)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function CategoryBubblesPanel({
  items,
}: {
  items: PolymarketWalletCategoryPerformance[];
}) {
  const maxVolume = Math.max(1, ...items.map((item) => item.volume));
  const display = items.slice(0, 7);

  return (
    <section className="wallet-panel wallet-bubble-panel" data-testid="category-bubbles">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Category Bubbles</p>
          <h2>Where the last 30 days clustered</h2>
        </div>
      </div>
      {display.length === 0 ? (
        <p className="wallet-muted">No 30-day category activity found for this wallet.</p>
      ) : (
        <div className="wallet-bubble-field">
          {display.map((item, index) => {
            const size = 92 + (item.volume / maxVolume) * 86;
            return (
              <div
                key={item.category}
                className={`wallet-category-bubble ${item.totalPnl >= 0 ? "profit" : "loss"}`}
                style={{
                  width: size,
                  height: size,
                  transform: `translateY(${index % 2 === 0 ? 0 : 18}px)`,
                }}
              >
                <span>{item.category}</span>
                <strong>{formatCurrency(item.totalPnl)}</strong>
                <em>{formatCompactCurrency(item.volume)} vol</em>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ActivityChart({
  points,
}: {
  points: PolymarketWalletActivityPoint[];
}) {
  const maxVolume = Math.max(1, ...points.map((point) => point.volume));
  const visible = points.slice(-30);

  return (
    <section className="wallet-panel wallet-chart-panel" data-testid="activity-chart">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">30D Flow</p>
          <h2>Trade activity</h2>
        </div>
      </div>
      <div className="wallet-bar-chart" aria-label="Last 30 days trade volume">
        {visible.map((point) => (
          <div key={point.date} className="wallet-bar-column" title={`${point.date}: ${formatCurrency(point.volume)} volume`}>
            <span
              className={point.sellCount > point.buyCount ? "sell" : "buy"}
              style={{ height: `${Math.max(6, (point.volume / maxVolume) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="wallet-chart-axis">
        <span>{visible[0] ? formatShortDate(`${visible[0].date}T00:00:00Z`) : "Start"}</span>
        <span>{visible[visible.length - 1] ? formatShortDate(`${visible[visible.length - 1].date}T00:00:00Z`) : "Now"}</span>
      </div>
    </section>
  );
}

function CategoryPnlChart({
  items,
}: {
  items: PolymarketWalletCategoryPerformance[];
}) {
  const maxAbs = Math.max(1, ...items.map((item) => Math.abs(item.totalPnl)));

  return (
    <section className="wallet-panel wallet-chart-panel" data-testid="category-pnl-chart">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Profit Map</p>
          <h2>Category P&amp;L</h2>
        </div>
      </div>
      <div className="wallet-pnl-bars">
        {items.slice(0, 7).map((item) => (
          <div key={item.category} className="wallet-pnl-row">
            <span>{item.category}</span>
            <div className="wallet-pnl-track">
              <i
                className={item.totalPnl >= 0 ? "positive" : "negative"}
                style={{ width: `${Math.max(4, (Math.abs(item.totalPnl) / maxAbs) * 100)}%` }}
              />
            </div>
            <strong className={pnlClass(item.totalPnl)}>{formatCurrency(item.totalPnl)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function PositionExposureChart({
  positions,
}: {
  positions: PolymarketWalletPosition[];
}) {
  const display = positions.slice(0, 5);
  const maxNotional = Math.max(1, ...display.map((position) => position.notionalValue));

  return (
    <section className="wallet-panel wallet-chart-panel" data-testid="position-exposure-chart">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Exposure</p>
          <h2>Largest open positions</h2>
        </div>
      </div>
      <div className="wallet-exposure-list">
        {display.map((position) => (
          <div key={`${position.conditionId}-${position.outcome}`} className="wallet-exposure-row">
            <div>
              <span>{position.title}</span>
              <em>{position.category} · {formatPrice(position.currentPrice)}</em>
            </div>
            <div className="wallet-exposure-meter">
              <i style={{ width: `${Math.max(5, (position.notionalValue / maxNotional) * 100)}%` }} />
            </div>
            <strong>{formatCurrency(position.notionalValue)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecommendationMarketsPanel({
  markets,
}: {
  markets: PolymarketWalletRecommendedMarket[];
}) {
  return (
    <section className="wallet-panel wallet-recommendation-panel" data-testid="dashboard-recommendations">
      <div className="wallet-panel-head">
        <div>
          <p className="wallet-panel-kicker">Similar Markets</p>
          <h2>Markets matched to wallet history</h2>
        </div>
        <a className="wallet-secondary-button" href="/v1/recommendations" title="Recommendation endpoint">
          /v1/recommendations
        </a>
      </div>
      {markets.length === 0 ? (
        <p className="wallet-muted">No live markets matched the wallet's strongest categories right now.</p>
      ) : (
        <div className="wallet-recommendation-grid">
          {markets.map((market) => (
            <a
              key={market.marketId}
              className="wallet-rec-card"
              href={market.externalUrl ?? "https://polymarket.com"}
              target="_blank"
              rel="noreferrer"
            >
              <div className="wallet-rec-card-top">
                <span className="wallet-chip">{market.category}</span>
                <strong>{formatPercent(market.personalFit)} fit</strong>
              </div>
              <h3>{market.title}</h3>
              <div className="wallet-rec-stats">
                <span>{formatPercent(market.marketImpliedChance)} market-implied chance</span>
                <span>{formatCompactCurrency(market.volume)} volume</span>
              </div>
              <p>{market.rationale.join(" ")}</p>
            </a>
          ))}
        </div>
      )}
      <p className="wallet-muted wallet-decision-copy">
        Decision support only. Market-implied chance comes from Polymarket YES price; fit score is a wallet-history match, not a promise of profit.
      </p>
    </section>
  );
}

function WrappedSection({
  payload,
}: {
  payload: PolymarketWalletDashboardPayload;
}) {
  const cards = [
    {
      label: "Top Category",
      value: payload.wrapped.topCategory ?? "No clear winner",
      note: payload.analytics30d.bestCategory
        ? "Strongest marked category in this 30-day wallet view."
        : "More trade history is needed for a stronger read.",
    },
    {
      label: "Biggest Win",
      value: payload.wrapped.biggestWinTitle ?? "No profitable position",
      note: payload.analytics30d.bestPosition
        ? formatCurrency(payload.analytics30d.bestPosition.totalPnl)
        : "No positive current P&L returned.",
    },
    {
      label: "Biggest Drag",
      value: payload.wrapped.biggestDragTitle ?? "No major drag",
      note: payload.analytics30d.worstPosition
        ? formatCurrency(payload.analytics30d.worstPosition.totalPnl)
        : "No negative current P&L returned.",
    },
    {
      label: "Trading Personality",
      value: payload.wrapped.tradingPersonality,
      note: `${payload.analytics30d.tradeCount} trades across ${payload.categoryPerformance.length} categories.`,
    },
  ];

  return (
    <section className="wallet-wrapped" data-testid="wallet-wrapped">
      <div className="wallet-wrapped-intro">
        <p className="wallet-panel-kicker">Wallet Wrapped</p>
        <h2>Your 30-day prediction-market tape</h2>
      </div>
      <div className="wallet-wrapped-grid">
        {cards.map((card) => (
          <article key={card.label} className="wallet-wrapped-card">
            <p>{card.label}</p>
            <h3>{card.value}</h3>
            <span>{card.note}</span>
          </article>
        ))}
      </div>
      <div className="wallet-watchlist">
        <p className="wallet-panel-kicker">Next Markets To Watch</p>
        {payload.wrapped.nextMarketsToWatch.length === 0 ? (
          <p className="wallet-muted">No matched live markets available right now.</p>
        ) : (
          <ol>
            {payload.wrapped.nextMarketsToWatch.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export function PolymarketWalletDashboard({
  initialWalletAddress,
}: PolymarketWalletDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [walletInput, setWalletInput] = useState(initialWalletAddress);
  const [loading, setLoading] = useState(Boolean(normalizeWalletAddress(initialWalletAddress)));
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<PolymarketWalletDashboardPayload | null>(null);

  useEffect(() => {
    setWalletInput(initialWalletAddress);
  }, [initialWalletAddress]);

  useEffect(() => {
    const requestedWallet = initialWalletAddress.trim();
    if (!requestedWallet) {
      setLoading(false);
      setError(null);
      setPayload(null);
      return;
    }

    const normalizedWallet = normalizeWalletAddress(requestedWallet);
    if (!normalizedWallet) {
      setLoading(false);
      setPayload(null);
      setError("Wallet must be a valid 0x address.");
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/dashboard/polymarket/wallet?walletAddress=${normalizedWallet}`, {
          cache: "no-store",
        });
        const body = (await response.json()) as ApiResponse<PolymarketWalletDashboardPayload>;

        if (cancelled) return;

        if (!response.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to load wallet dashboard." : body.error.message);
        }

        setPayload(body.data);
      } catch (loadError) {
        if (cancelled) return;
        const message = loadError instanceof Error
          ? loadError.message
          : "Unable to load wallet dashboard.";
        setPayload(null);
        setError(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [initialWalletAddress]);

  function applyWalletAddress() {
    const normalizedWallet = normalizeWalletAddress(walletInput);
    if (!normalizedWallet) {
      setError("Wallet must be a valid 0x address.");
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("walletAddress", normalizedWallet);
    params.delete("userId");
    setError(null);
    router.push(`${pathname}?${params.toString()}`);
  }

  function clearWalletAddress() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("walletAddress");
    params.delete("userId");
    setError(null);
    setPayload(null);
    router.push(params.toString() ? `${pathname}?${params.toString()}` : pathname);
  }

  const hasWallet = Boolean(initialWalletAddress.trim());
  const edgeHref = payload
    ? `/edge?exchange=polymarket&walletAddress=${encodeURIComponent(payload.requestedWallet)}`
    : "/edge?exchange=polymarket";

  return (
    <main className="wallet-dashboard-shell">
      <section className="wallet-hero">
        <div className="wallet-hero-copy">
          <p className="wallet-hero-kicker">Wallet Command Center</p>
          <h1>Polymarket portfolio dashboard</h1>
          <p className="wallet-hero-text">
            Paste any wallet address to pull live positions, recent trades, category exposure, and wallet-level P&amp;L in one screen.
          </p>
          <div className="wallet-hero-actions">
            <a href={edgeHref} className="wallet-primary-link">Open Edge View</a>
            <p className="wallet-hero-caption">Read-only dashboard powered by Polymarket profile and data APIs.</p>
          </div>
        </div>

        <div className="wallet-control-card">
          <label className="wallet-control-label" htmlFor="dashboard-wallet-input">Wallet address</label>
          <input
            id="dashboard-wallet-input"
            className="wallet-control-input"
            value={walletInput}
            placeholder="0x..."
            onChange={(event) => setWalletInput(event.target.value)}
            data-testid="dashboard-wallet-input"
          />
          <div className="wallet-control-actions">
            <button
              type="button"
              className="wallet-primary-button"
              onClick={applyWalletAddress}
              data-testid="dashboard-wallet-apply"
            >
              Load wallet
            </button>
            {hasWallet && (
              <button
                type="button"
                className="wallet-secondary-button"
                onClick={clearWalletAddress}
              >
                Clear
              </button>
            )}
          </div>
          <p className="wallet-control-footnote">
            Use the same `walletAddress` query pattern supported on the Edge screen.
          </p>
        </div>
      </section>

      {!hasWallet && (
        <section className="wallet-empty-state" data-testid="dashboard-empty-state">
          <div className="wallet-empty-orbit" />
          <div>
            <p className="wallet-panel-kicker">No wallet loaded</p>
            <h2>Start with a Polymarket wallet address</h2>
            <p className="wallet-muted">
              Add `walletAddress=0x...` to the URL or paste a wallet above to load positions, recent trades, and category exposure.
            </p>
          </div>
        </section>
      )}

      {error && (
        <section className="wallet-error-banner" data-testid="dashboard-error">
          <strong>Dashboard unavailable.</strong> {error}
        </section>
      )}

      {loading && (
        <section className="wallet-loading-state">
          <div className="wallet-loading-grid">
            <div className="wallet-loading-card" />
            <div className="wallet-loading-card" />
            <div className="wallet-loading-card" />
            <div className="wallet-loading-card" />
          </div>
        </section>
      )}

      {!loading && payload && (
        <>
          <section className="wallet-summary-strip">
            <div className="wallet-status-card">
              <p className="wallet-panel-kicker">Live wallet · 30D analysis</p>
              <h2>{payload.profile.pseudonym ?? payload.profile.name ?? "Anonymous trader"}</h2>
              <p className="wallet-status-meta">
                Requested {payload.requestedWallet}
              </p>
              <p className="wallet-status-meta">
                {payload.usedProxyWallet ? `Resolved via proxy ${payload.resolvedWallet}` : `Using wallet ${payload.resolvedWallet}`}
              </p>
              <p className="wallet-status-meta">Last updated {formatTimestamp(payload.summary.lastUpdated)}</p>
            </div>

            <div className="wallet-stats-grid">
              <WalletStatCard
                label="30D Trades"
                value={payload.analytics30d.tradeCount.toString()}
                note={`${payload.analytics30d.buyCount} buys · ${payload.analytics30d.sellCount} sells from public trade history.`}
              />
              <WalletStatCard
                label="30D Volume"
                value={formatCompactCurrency(payload.analytics30d.volume)}
                note="Estimated trade notional from size times price."
              />
              <WalletStatCard
                label="Best Category"
                value={payload.analytics30d.bestCategory ?? "None"}
                note="Category match used to find similar live markets."
              />
              <WalletStatCard
                label="Total P&L"
                value={formatCurrency(payload.summary.totalPnl)}
                note="Current marked P&L from open Polymarket positions."
                tone={payload.summary.totalPnl >= 0 ? "positive" : "negative"}
              />
            </div>
          </section>

          <section className="wallet-story-grid">
            <CategoryBubblesPanel items={payload.categoryPerformance} />
            <ActivityChart points={payload.analytics30d.activity} />
            <CategoryPnlChart items={payload.categoryPerformance} />
            <PositionExposureChart positions={payload.positions} />
          </section>

          <RecommendationMarketsPanel markets={payload.recommendedMarkets} />

          <section className="wallet-dashboard-grid">
            <div className="wallet-dashboard-main">
              <PositionsTable positions={payload.positions} />
            </div>
            <div className="wallet-dashboard-side">
              <CategoryBreakdownCard items={payload.categoryBreakdown} />
              <TradesPanel trades={payload.recentTrades} />
            </div>
          </section>

          <section className="wallet-analyst-section" data-testid="wallet-analyst">
            <PnlChatPanel payload={payload} mode="full" />
          </section>

          <WrappedSection payload={payload} />
        </>
      )}
    </main>
  );
}
