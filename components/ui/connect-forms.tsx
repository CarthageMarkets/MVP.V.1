"use client";

import { useState } from "react";

type FormState = "idle" | "loading" | "success" | "error";

export function ConnectForms({ connected: initialConnected }: { connected: boolean }) {
  const [connected, setConnected] = useState(initialConnected);
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const [apiKey, setApiKey] = useState("");

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    setError("");

    try {
      const res = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "connect", apiKey }),
      });
      const data = await res.json();

      if (data.ok) {
        setConnected(true);
        setState("success");
        setApiKey("");
      } else {
        setError(data.error || "Connection failed");
        setState("error");
      }
    } catch {
      setError("Network error. Try again.");
      setState("error");
    }
  }

  async function handleDisconnect() {
    setState("loading");
    try {
      await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      setConnected(false);
      setState("idle");
    } catch {
      setState("idle");
    }
  }

  if (connected) {
    return (
      <div className="connect-card" style={{ borderTop: "3px solid var(--good)" }}>
        <div className="connect-card-header">
          <div className="connect-card-title">
            <span className="badge good">Connected</span>
          </div>
        </div>
        <p className="text-secondary" style={{ fontSize: 13, marginBottom: 8 }}>
          Your Dome API key is active. Live data from both Kalshi and Polymarket is enabled.
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <span className="exchange-tag kalshi" style={{ fontSize: 12, padding: "4px 12px" }}>
            Kalshi
          </span>
          <span className="exchange-tag poly" style={{ fontSize: 12, padding: "4px 12px" }}>
            Polymarket
          </span>
        </div>
        <button
          onClick={handleDisconnect}
          className="btn btn-outline"
          disabled={state === "loading"}
        >
          {state === "loading" ? "Disconnecting..." : "Disconnect"}
        </button>
      </div>
    );
  }

  return (
    <div className="connect-card" style={{ borderTop: "3px solid var(--blue)" }}>
      <div className="connect-card-header">
        <div className="connect-card-title" style={{ fontSize: 16, fontWeight: 600 }}>
          Connect with Dome
        </div>
      </div>
      <p className="text-secondary" style={{ fontSize: 13, marginBottom: 6 }}>
        Dome aggregates data from both Kalshi and Polymarket with a single API key.
        One connection gives you live markets, prices, and wallet analytics across both exchanges.
      </p>
      <p className="text-secondary" style={{ fontSize: 13, marginBottom: 16 }}>
        Get your free API key at{" "}
        <a href="https://dashboard.domeapi.io/" target="_blank" rel="noopener noreferrer">
          dashboard.domeapi.io
        </a>
      </p>

      <form onSubmit={handleConnect}>
        <div className="form-field">
          <label className="form-label">Dome API Key</label>
          <input
            type="text"
            className="form-input"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="dome_xxxxxxxxxxxxxxxxxxxxxxxx"
            required
          />
        </div>
        {error && <p className="form-error">{error}</p>}
        <button
          type="submit"
          className="btn"
          style={{ background: "var(--blue)", color: "#fff" }}
          disabled={state === "loading"}
        >
          {state === "loading" ? "Connecting..." : "Connect"}
        </button>
      </form>

      <div style={{ marginTop: 20, padding: "12px 16px", background: "var(--surface-2)", borderRadius: "var(--radius)", fontSize: 12 }}>
        <p style={{ fontWeight: 600, marginBottom: 6, color: "var(--text-secondary)" }}>What you get:</p>
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 4 }}>
          <li style={{ color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--good)", marginRight: 6 }}>&#10003;</span>
            Real-time market prices from Kalshi &amp; Polymarket
          </li>
          <li style={{ color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--good)", marginRight: 6 }}>&#10003;</span>
            Historical candlestick and orderbook data
          </li>
          <li style={{ color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--good)", marginRight: 6 }}>&#10003;</span>
            Wallet analytics and P&amp;L tracking
          </li>
          <li style={{ color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--good)", marginRight: 6 }}>&#10003;</span>
            Cross-platform market matching
          </li>
        </ul>
      </div>
    </div>
  );
}
