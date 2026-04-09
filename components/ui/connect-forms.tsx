"use client";

import { useState } from "react";

type FormState = "idle" | "loading" | "success" | "error";

function KalshiForm({ connected: initialConnected }: { connected: boolean }) {
  const [connected, setConnected] = useState(initialConnected);
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    setError("");

    try {
      const res = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: "kalshi", action: "connect", apiKey, privateKey }),
      });
      const data = await res.json();

      if (data.ok) {
        setConnected(true);
        setState("success");
        setApiKey("");
        setPrivateKey("");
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
        body: JSON.stringify({ platform: "kalshi", action: "disconnect" }),
      });
      setConnected(false);
      setState("idle");
    } catch {
      setState("idle");
    }
  }

  return (
    <div className="connect-card kalshi-border">
      <div className="connect-card-header">
        <div className="connect-card-title">
          <span className="exchange-tag kalshi" style={{ fontSize: 12, padding: "4px 12px" }}>
            Kalshi
          </span>
          {connected && (
            <span className="badge good" style={{ marginLeft: 8 }}>Connected</span>
          )}
        </div>
      </div>

      {connected ? (
        <div>
          <p className="text-secondary" style={{ fontSize: 13, marginBottom: 12 }}>
            Your Kalshi account is connected. Live positions and market data will be used.
          </p>
          <button
            onClick={handleDisconnect}
            className="btn btn-outline"
            disabled={state === "loading"}
          >
            {state === "loading" ? "Disconnecting..." : "Disconnect"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleConnect}>
          <p className="text-secondary" style={{ fontSize: 13, marginBottom: 16 }}>
            Enter your Kalshi API credentials. Get them from{" "}
            <a href="https://kalshi.com/settings/api" target="_blank" rel="noopener noreferrer">
              kalshi.com/settings/api
            </a>
          </p>
          <div className="form-field">
            <label className="form-label">API Key</label>
            <input
              type="text"
              className="form-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Your Kalshi API key"
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Private Key (RSA)</label>
            <textarea
              className="form-input form-textarea"
              value={privateKey}
              onChange={(e) => setPrivateKey(e.target.value)}
              placeholder="-----BEGIN RSA PRIVATE KEY-----&#10;..."
              required
              rows={4}
            />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-kalshi" disabled={state === "loading"}>
            {state === "loading" ? "Connecting..." : "Connect Kalshi"}
          </button>
        </form>
      )}
    </div>
  );
}

function PolymarketForm({ connected: initialConnected }: { connected: boolean }) {
  const [connected, setConnected] = useState(initialConnected);
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [secret, setSecret] = useState("");
  const [passphrase, setPassphrase] = useState("");

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    setError("");

    try {
      const res = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "polymarket",
          action: "connect",
          apiKey,
          secret,
          passphrase,
        }),
      });
      const data = await res.json();

      if (data.ok) {
        setConnected(true);
        setState("success");
        setApiKey("");
        setSecret("");
        setPassphrase("");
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
        body: JSON.stringify({ platform: "polymarket", action: "disconnect" }),
      });
      setConnected(false);
      setState("idle");
    } catch {
      setState("idle");
    }
  }

  return (
    <div className="connect-card poly-border">
      <div className="connect-card-header">
        <div className="connect-card-title">
          <span className="exchange-tag poly" style={{ fontSize: 12, padding: "4px 12px" }}>
            Polymarket
          </span>
          {connected && (
            <span className="badge good" style={{ marginLeft: 8 }}>Connected</span>
          )}
        </div>
      </div>

      {connected ? (
        <div>
          <p className="text-secondary" style={{ fontSize: 13, marginBottom: 12 }}>
            Your Polymarket account is connected. Live positions and market data will be used.
          </p>
          <button
            onClick={handleDisconnect}
            className="btn btn-outline"
            disabled={state === "loading"}
          >
            {state === "loading" ? "Disconnecting..." : "Disconnect"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleConnect}>
          <p className="text-secondary" style={{ fontSize: 13, marginBottom: 16 }}>
            Enter your Polymarket CLOB API credentials. Create them from your{" "}
            <a href="https://polymarket.com/settings" target="_blank" rel="noopener noreferrer">
              Polymarket settings
            </a>
          </p>
          <div className="form-field">
            <label className="form-label">API Key</label>
            <input
              type="text"
              className="form-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Your Polymarket API key"
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">API Secret</label>
            <input
              type="password"
              className="form-input"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Your API secret"
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Passphrase</label>
            <input
              type="password"
              className="form-input"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Your API passphrase"
              required
            />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-poly" disabled={state === "loading"}>
            {state === "loading" ? "Connecting..." : "Connect Polymarket"}
          </button>
        </form>
      )}
    </div>
  );
}

export function ConnectForms({
  kalshiConnected,
  polyConnected,
}: {
  kalshiConnected: boolean;
  polyConnected: boolean;
}) {
  return (
    <div className="connect-grid">
      <KalshiForm connected={kalshiConnected} />
      <PolymarketForm connected={polyConnected} />
    </div>
  );
}
