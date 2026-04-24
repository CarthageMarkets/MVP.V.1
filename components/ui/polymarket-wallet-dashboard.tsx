"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { normalizeWalletAddress } from "@/modules/edge/contracts";
import { FloatingPnlChat } from "@/components/ui/pnl-chat";
import type {
  ApiResponse,
  PolymarketWalletCategoryBreakdown,
  PolymarketWalletDashboardPayload,
  PolymarketWalletPosition,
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

function formatTimestamp(value: string | null): string {
  if (!value) return "No recent activity";
  return new Date(value).toLocaleString();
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
              <p className="wallet-panel-kicker">Live wallet</p>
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
                label="Open Positions"
                value={payload.summary.openPositions.toString()}
                note="Open contracts tracked from current wallet positions."
              />
              <WalletStatCard
                label="Notional Value"
                value={formatCompactCurrency(payload.summary.notionalValue)}
                note="Mark-to-market value using current Polymarket prices."
              />
              <WalletStatCard
                label="Cash P&L"
                value={formatCurrency(payload.summary.cashPnl)}
                note="Open-position cash P&L returned by Polymarket."
                tone={payload.summary.cashPnl >= 0 ? "positive" : "negative"}
              />
              <WalletStatCard
                label="Total P&L"
                value={formatCurrency(payload.summary.totalPnl)}
                note={`${payload.summary.recentTradeCount} recent trades pulled into the feed.`}
                tone={payload.summary.totalPnl >= 0 ? "positive" : "negative"}
              />
            </div>
          </section>

          <section className="wallet-dashboard-grid">
            <div className="wallet-dashboard-main">
              <PositionsTable positions={payload.positions} />
            </div>
            <div className="wallet-dashboard-side">
              <CategoryBreakdownCard items={payload.categoryBreakdown} />
              <TradesPanel trades={payload.recentTrades} />
            </div>
          </section>

          <FloatingPnlChat payload={payload} />
        </>
      )}
    </main>
  );
}
