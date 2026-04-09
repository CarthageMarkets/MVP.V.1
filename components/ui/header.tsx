import type { Exchange } from "@/modules/edge/markets";
import type { ConnectionStatus } from "@/modules/ingestion/credentials";

export function Header({
  activeExchange,
  connections,
}: {
  activeExchange: Exchange;
  connections?: ConnectionStatus;
}) {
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
          <a href="/dashboard">Dashboard</a>
          <a href="/edge" className="active">Edge</a>
        </nav>
      </div>

      <div className="header-right">
        {connections && (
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

        <div className="exchange-toggle">
          <a
            href="/edge?exchange=kalshi"
            className={`exchange-btn${activeExchange === "kalshi" ? " active-kalshi" : ""}`}
          >
            KALSHI
          </a>
          <a
            href="/edge?exchange=polymarket"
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
      </div>
    </header>
  );
}
