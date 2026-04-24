import { Header } from "@/components/ui/header";
import { getConnectionStatus } from "@/modules/ingestion/credentials";

export default async function SettingsPage() {
  const status = await getConnectionStatus();

  return (
    <>
      <Header activeView="edge" activeExchange="polymarket" connections={status} />
      <div className="settings-layout">
        <div className="settings-shell">
          <aside className="settings-sidebar">
            <a href="/edge" className="back-link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back to Edge
            </a>

            <h1 className="settings-title">Settings</h1>
            <p className="settings-subtitle">Manage your account, preferences, and exchange links.</p>

            <nav className="settings-nav">
              <a href="#common" className="settings-nav-item">Common</a>
              <a href="#connect-accounts" className="settings-nav-item">Connect Accounts</a>
              <a href="#delete-account" className="settings-nav-item danger">Delete Account</a>
            </nav>
          </aside>

          <main className="settings-main">
            <section id="common" className="settings-section">
              <h2>Common</h2>
              <p className="settings-copy">
                Core app defaults used across Dashboard and Edge.
              </p>
              <div className="settings-card">
                <div className="status-row">
                  <span>Default exchange</span>
                  <span className="badge good">Polymarket</span>
                </div>
                <div className="status-row">
                  <span>Timezone</span>
                  <span className="badge">America/New_York</span>
                </div>
                <div className="status-row">
                  <span>News panel</span>
                  <span className="badge good">Enabled</span>
                </div>
                <div className="status-row">
                  <span>Backtest chat</span>
                  <span className="badge good">Enabled</span>
                </div>
              </div>
            </section>

            <section id="connect-accounts" className="settings-section">
              <h2>Connect Accounts</h2>
              <p className="settings-copy">
                Connect market accounts for position tracking and execution analytics.
              </p>
              <div className="settings-grid">
                <article className="settings-card account-card poly">
                  <div className="account-card-head">
                    <h3>Polymarket</h3>
                    <span className={`badge ${status.polymarket ? "good" : "warn"}`}>
                      {status.polymarket ? "Live" : "Disconnected"}
                    </span>
                  </div>
                  <p className="text-secondary">
                    Live market data is enabled for Polymarket in this phase.
                  </p>
                  <button className="btn btn-poly" type="button" disabled>
                    Connected
                  </button>
                </article>

                <article className="settings-card account-card kalshi">
                  <div className="account-card-head">
                    <h3>Kalshi</h3>
                    <span className={`badge ${status.kalshi ? "good" : "warn"}`}>
                      {status.kalshi ? "Connected" : "Not connected"}
                    </span>
                  </div>
                  <p className="text-secondary">
                    Kalshi account linking will be re-enabled in an upcoming phase.
                  </p>
                  <button className="btn btn-outline" type="button" disabled>
                    Coming Soon
                  </button>
                </article>
              </div>
            </section>

            <section id="delete-account" className="settings-section">
              <h2>Delete Account</h2>
              <p className="settings-copy">
                This action is permanent. Expand the panel below for full impact details.
              </p>
              <details className="settings-card delete-card">
                <summary>Delete account permanently</summary>
                <div className="delete-content">
                  <p>
                    Deleting your account will remove your local profile, saved preferences, and
                    cached analytics from this workspace.
                  </p>
                  <ul>
                    <li>Open positions snapshots are removed from local storage.</li>
                    <li>P&L history and chart presets are removed.</li>
                    <li>Connected account metadata is cleared.</li>
                  </ul>
                  <button className="btn btn-outline" type="button">
                    Request Account Deletion
                  </button>
                </div>
              </details>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
