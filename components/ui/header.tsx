import type { Exchange } from "@/modules/edge/markets";
import type { ConnectionStatus } from "@/modules/ingestion/credentials";
import type { AppView } from "@/modules/shared/types";

export function Header({
  activeView,
  activeExchange,
  connections,
  walletAddress,
}: {
  activeView: AppView;
  activeExchange?: Exchange;
  connections?: ConnectionStatus;
  walletAddress?: string | null;
}) {
  const walletQuery = walletAddress
    ? `?walletAddress=${encodeURIComponent(walletAddress)}`
    : "";
  const dashboardHref = `/dashboard${walletQuery}`;
  const edgeHref = activeExchange
    ? `/edge?exchange=${activeExchange}${walletAddress ? `&walletAddress=${encodeURIComponent(walletAddress)}` : ""}`
    : `/edge${walletQuery}`;
  const edgeKalshiHref = walletAddress
    ? `/edge?exchange=kalshi&walletAddress=${encodeURIComponent(walletAddress)}`
    : "/edge?exchange=kalshi";
  const edgePolymarketHref = walletAddress
    ? `/edge?exchange=polymarket&walletAddress=${encodeURIComponent(walletAddress)}`
    : "/edge?exchange=polymarket";

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
            <polyline points="16 7 22 7 22 13" />
          </svg>
          Carthage Markets
        </div>
        <nav className="header-nav">
          <a href={dashboardHref} className={activeView === "dashboard" ? "active" : ""}>Dashboard</a>
          <a href={edgeHref} className={activeView === "edge" ? "active" : ""}>Edge</a>
        </nav>
      </div>

      <div className="header-right">
        {walletAddress && (
          <div className="wallet-badge" title={walletAddress}>
            <span className="wallet-badge-dot" />
            {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </div>
        )}

        {connections && activeView === "edge" && (
          <div className="connection-dots">
            <span className="conn-indicator">
              <span className={`conn-dot ${connections.kalshi ? "connected" : "disconnected"}`} />
              K
            </span>
            <span className="conn-indicator">
              <span className={`conn-dot ${connections.polymarket ? "connected" : "disconnected"}`} />
              P
            </span>
          </div>
        )}

        {activeView === "edge" && (
          <>
            <div className="exchange-toggle">
              <a
                href={edgeKalshiHref}
                className={`exchange-btn${activeExchange === "kalshi" ? " active-kalshi" : ""}`}
              >
                KALSHI
              </a>
              <a
                href={edgePolymarketHref}
                className={`exchange-btn${activeExchange === "polymarket" ? " active-poly" : ""}`}
              >
                POLYMARKET
              </a>
            </div>

            <a href="/edge/settings" className="user-avatar" title="Settings &amp; Connect">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </a>
          </>
        )}
      </div>
    </header>
  );
}
