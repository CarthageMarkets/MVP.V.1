"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import type { ApiResponse } from "@/modules/shared/types";
import type { PolymarketDashboardMarket } from "@/modules/ingestion/polymarket";

type PolymarketPayload = {
  source: "polymarket";
  limit: number;
  offset: number;
  markets: PolymarketDashboardMarket[];
};

function formatPercent(value: number | null): string {
  if (value === null) return "-";
  return `${(value * 100).toFixed(1)}%`;
}

function formatVolume(value: number | null): string {
  if (value === null) return "-";
  return `$${Math.round(value).toLocaleString()}`;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markets, setMarkets] = useState<PolymarketDashboardMarket[]>([]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/dashboard/polymarket/markets?limit=20", {
          cache: "no-store"
        });
        const data = (await response.json()) as ApiResponse<PolymarketPayload>;

        if (!mounted) return;

        if (!data.ok) {
          setError(data.error.message);
          setMarkets([]);
          return;
        }

        setMarkets(data.data.markets);
      } catch {
        if (!mounted) return;
        setError("Could not load Polymarket markets.");
        setMarkets([]);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="container">
      <h1>Dashboard (Free)</h1>
      <p className="muted">Polymarket-only focus for this phase.</p>

      <Card title="Live Polymarket Markets">
        {loading && <p>Loading markets from Polymarket...</p>}

        {!loading && error && <p className="badge warn">{error}</p>}

        {!loading && !error && markets.length === 0 && (
          <p>No active markets found right now.</p>
        )}

        {!loading && !error && markets.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>Market</th>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>Event</th>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>Yes</th>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>No</th>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>24h Volume</th>
                  <th style={{ textAlign: "left", padding: "8px 4px" }}>Ends</th>
                </tr>
              </thead>
              <tbody>
                {markets.map((market) => (
                  <tr key={market.id}>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>
                      <a
                        href={market.slug ? `https://polymarket.com/event/${market.eventSlug}` : "https://polymarket.com"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {market.question}
                      </a>
                    </td>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>{market.eventTitle}</td>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>{formatPercent(market.yesPrice)}</td>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>{formatPercent(market.noPrice)}</td>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>{formatVolume(market.volume24hr)}</td>
                    <td style={{ padding: "8px 4px", verticalAlign: "top" }}>
                      {market.endDate ? new Date(market.endDate).toLocaleString() : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}
