import type { EdgePayload } from "@/modules/shared/types";

function GateStatus({ payload }: { payload: EdgePayload }) {
  if (payload.gate.allow) {
    return (
      <div className="gate-bar active">
        <span className="status-dot live" />
        Recommendations active
      </div>
    );
  }
  return (
    <div className="gate-bar degraded" aria-live="polite">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      {payload.degradedMessage ?? "System degraded"}
    </div>
  );
}

function PositionContextCard({ payload }: { payload: EdgePayload }) {
  const ctx = payload.context.data;
  return (
    <section className="card">
      <h3>Position Context</h3>
      {ctx ? (
        <>
          <div className="stat-row">
            <span className="stat-label">Avg Entry</span>
            <span className="stat-value">{ctx.avgEntry}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Max Payout</span>
            <span className="stat-value positive">${ctx.maxPayoutAfterFees.toLocaleString()}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Max Loss</span>
            <span className="stat-value negative">${ctx.maxLoss.toLocaleString()}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Hours Held</span>
            <span className="stat-value">{ctx.hoursHeld}h</span>
          </div>
          <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            As of {new Date(ctx.asOfIso).toLocaleDateString()}
          </p>
        </>
      ) : (
        <p className="muted" style={{ fontSize: 13 }}>{payload.context.copy.next}</p>
      )}
    </section>
  );
}

function ComparatorCard({ payload }: { payload: EdgePayload }) {
  const comp = payload.comparator.data;
  return (
    <section className="card">
      <h3>Best Venue Comparator</h3>
      {comp ? (
        <>
          <div className="stat-row">
            <span className="stat-label">Market</span>
            <span className="stat-value">{comp.marketId}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Confidence</span>
            <span className="stat-value">{(comp.confidenceScore * 100).toFixed(0)}%</span>
          </div>
          <div className="confidence-meter">
            <div
              className={`confidence-fill ${
                comp.confidenceScore >= 0.9 ? "high" : comp.confidenceScore >= 0.8 ? "mid" : "low"
              }`}
              style={{ width: `${comp.confidenceScore * 100}%` }}
            />
          </div>
          {payload.recommendationVisible ? (
            <>
              <div className="stat-row" style={{ marginTop: 8 }}>
                <span className="stat-label">Recommended</span>
                <span className={`exchange-tag ${comp.venue === "Kalshi" ? "kalshi" : "poly"}`}>
                  {comp.venue}
                </span>
              </div>
              <p className="text-secondary" style={{ fontSize: 12, marginTop: 4 }}>
                {comp.rationale}
              </p>
            </>
          ) : (
            <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
              Recommendation hidden — confidence or safety policy.
            </p>
          )}
          {comp.error && (
            <p className="badge warn" style={{ marginTop: 8 }}>{comp.error.message}</p>
          )}
        </>
      ) : (
        <p className="muted" style={{ fontSize: 13 }}>{payload.comparator.copy.next}</p>
      )}
    </section>
  );
}

function WinRateCard({ payload }: { payload: EdgePayload }) {
  const data = payload.winRate.data;
  return (
    <section className="card">
      <h3>Win Rate by Category</h3>
      {data ? (
        <div>
          {data.map((row) => (
            <div key={row.category} className="winrate-row">
              <span className="winrate-category">{row.category}</span>
              <div className="winrate-bar-track">
                <div className="winrate-bar-fill" style={{ width: `${row.winRate * 100}%` }} />
              </div>
              <span className="winrate-pct">{(row.winRate * 100).toFixed(0)}%</span>
              <span className="winrate-sample">{row.sampleSize}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted" style={{ fontSize: 13 }}>{payload.winRate.copy.next}</p>
      )}
    </section>
  );
}

function RoiCard({ payload }: { payload: EdgePayload }) {
  const data = payload.roi.data;
  return (
    <section className="card">
      <h3>ROI Curve</h3>
      {data ? (
        <div>
          {data.map((row) => (
            <div key={row.timestamp} className="roi-row">
              <span className="roi-date">{row.timestamp}</span>
              <span className={`roi-value ${row.roi >= 0 ? "positive" : "negative"}`}>
                {row.roi >= 0 ? "+" : ""}{(row.roi * 100).toFixed(1)}%
                {row.interpolated ? " *" : ""}
              </span>
            </div>
          ))}
          <p className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            * estimated interval
          </p>
        </div>
      ) : (
        <p className="muted" style={{ fontSize: 13 }}>{payload.roi.copy.next}</p>
      )}
    </section>
  );
}

export function EdgeSidebar({ payload }: { payload: EdgePayload }) {
  return (
    <aside className="sidebar">
      <GateStatus payload={payload} />
      <PositionContextCard payload={payload} />
      <ComparatorCard payload={payload} />
      <WinRateCard payload={payload} />
      <RoiCard payload={payload} />
    </aside>
  );
}
