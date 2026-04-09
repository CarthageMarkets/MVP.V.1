import { Card } from "@/components/ui/card";
import { getEdgePayload } from "@/modules/edge/service";
import type { EdgeViewMode } from "@/modules/shared/types";

function parseMode(value: string | undefined): EdgeViewMode {
  if (value === "loading" || value === "empty" || value === "error" || value === "partial") {
    return value;
  }
  return "success";
}

export default async function EdgePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const mode = parseMode(typeof params.mode === "string" ? params.mode : undefined);
  const scoreRaw = typeof params.score === "string" ? params.score : "0.92";
  const parsedScore = Number(scoreRaw);
  const score = Number.isFinite(parsedScore) ? parsedScore : 0.92;
  const forceComparatorError = params.forceError === "true";
  const gateClosed = params.gate === "closed";

  const data = getEdgePayload(
    "pos-001",
    "mkt-2026-us-election",
    {
      freshnessMinutes: gateClosed ? 90 : 12,
      maxFreshnessMinutes: 60,
      ingestOk: !gateClosed,
      scoringOk: true
    },
    {
      mode,
      comparatorScore: score,
      forceComparatorError
    }
  );

  const comparator = data.comparator.data;

  return (
    <main className="container">
      <h1>Edge Dashboard (Pro)</h1>
      <p className="muted">Ownership: Dharma</p>

      {!data.gate.allow && data.degradedMessage && (
        <p aria-live="polite" className="badge warn">
          {data.degradedMessage}
        </p>
      )}
      {data.gate.allow && <p className="badge good">Recommendations active</p>}

      <div className="grid" style={{ marginTop: 16 }}>
        <Card title="Position Context Panel">
          <p className="muted">{data.context.copy.what}</p>
          {data.context.data ? (
            <>
              <p>Avg Entry: {data.context.data.avgEntry}</p>
              <p>Max Payout (after fees): ${data.context.data.maxPayoutAfterFees}</p>
              <p>Max Loss: ${data.context.data.maxLoss}</p>
              <p>Hours Held: {data.context.data.hoursHeld}</p>
              <p className="muted">As of: {data.context.data.asOfIso}</p>
            </>
          ) : (
            <p>{data.context.copy.next}</p>
          )}
        </Card>

        <Card title="Best Venue Comparator">
          <p className="muted">{data.comparator.copy.what}</p>
          {!comparator && <p>{data.comparator.copy.next}</p>}

          {comparator && (
            <>
              <p>Market: {comparator.marketId}</p>
              <p>Confidence: {comparator.confidenceScore.toFixed(2)}</p>
              <p>State: {comparator.confidenceState}</p>

              {data.recommendationVisible ? (
                <>
                  <p>Venue: {comparator.venue}</p>
                  <p className="muted">{comparator.rationale}</p>
                </>
              ) : (
                <p className="muted">
                  Recommendation hidden due to confidence/safety policy.
                </p>
              )}

              {comparator.error && <p className="badge warn">{comparator.error.message}</p>}
            </>
          )}
        </Card>

        <Card title="Win Rate by Category">
          <p className="muted">{data.winRate.copy.what}</p>
          {data.winRate.data ? (
            <ul>
              {data.winRate.data.map((row) => (
                <li key={row.category}>
                  {row.category}: {(row.winRate * 100).toFixed(0)}% ({row.sampleSize} trades)
                </li>
              ))}
            </ul>
          ) : (
            <p>{data.winRate.copy.next}</p>
          )}
        </Card>

        <Card title="ROI Curve">
          <p className="muted">{data.roi.copy.what}</p>
          {data.roi.data ? (
            <ul>
              {data.roi.data.map((row) => (
                <li key={row.timestamp}>
                  {row.timestamp}: {(row.roi * 100).toFixed(1)}%
                  {row.interpolated ? " (estimated interval)" : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p>{data.roi.copy.next}</p>
          )}
        </Card>
      </div>
    </main>
  );
}
