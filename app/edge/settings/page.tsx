import { Header } from "@/components/ui/header";
import { getConnectionStatus } from "@/modules/ingestion/credentials";

export default async function SettingsPage() {
  const status = await getConnectionStatus();

  return (
    <>
      <Header activeExchange="kalshi" connections={status} />
      <div className="settings-layout">
        <div className="settings-main">
          <a href="/edge" className="back-link">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Edge
          </a>

          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Connect Exchanges</h1>
          <p className="text-secondary" style={{ fontSize: 14, marginBottom: 32 }}>
            This build is currently Polymarket-first. Live market ingestion is enabled by default for Polymarket.
          </p>
          <div className="settings-card">
            <div className="status-row">
              <span>Polymarket</span>
              <span className="badge success">Live</span>
            </div>
            <div className="status-row">
              <span>Kalshi</span>
              <span className="badge warn">Not connected</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
