import { Header } from "@/components/ui/header";
import { getConnectionStatus } from "@/modules/ingestion/credentials";
import { ConnectForms } from "@/components/ui/connect-forms";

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
            Link your prediction market accounts to see real positions, live market data, and cross-venue analytics from both Kalshi and Polymarket.
          </p>

          <ConnectForms connected={status.dome} />
        </div>
      </div>
    </>
  );
}
