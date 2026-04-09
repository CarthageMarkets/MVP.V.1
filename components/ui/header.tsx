import type { Exchange } from "@/modules/edge/markets";

export function Header({ activeExchange }: { activeExchange: Exchange }) {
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

        <div className="user-avatar" title="Account">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
      </div>
    </header>
  );
}
