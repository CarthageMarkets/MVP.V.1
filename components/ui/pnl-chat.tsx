"use client";

import { useEffect, useMemo, useState } from "react";
import type { ApiResponse, PolymarketWalletDashboardPayload } from "@/modules/shared/types";

type Citation = {
  url: string;
  title?: string;
};

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
  citations?: Citation[];
};

type PnlChatResponse = {
  answer: string;
  citations: Citation[];
  source: "ai" | "fallback";
};

type PnlChatApiBody =
  | ApiResponse<PnlChatResponse>
  | { ok: false; error: string };

type PnlChatPanelProps = {
  payload: PolymarketWalletDashboardPayload;
  mode?: "mini" | "full";
  onClose?: () => void;
};

function buildInitialMessage(payload: PolymarketWalletDashboardPayload): ChatMessage {
  const topCategory = payload.categoryBreakdown[0];
  return {
    role: "assistant",
    content: topCategory
      ? `Ask about this wallet's P&L. Right now ${topCategory.category} is the biggest category by notional, and the wallet is sitting at ${payload.summary.totalPnl >= 0 ? "+" : ""}$${Math.abs(payload.summary.totalPnl).toLocaleString(undefined, { maximumFractionDigits: 2 })} total P&L.`
      : "Ask about this wallet's P&L, strongest category, or where profit is concentrated.",
  };
}

export function PnlChatPanel({
  payload,
  mode = "mini",
  onClose,
}: PnlChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [buildInitialMessage(payload)]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const popoutHref = `/dashboard/chat?walletAddress=${encodeURIComponent(payload.requestedWallet)}`;

  useEffect(() => {
    setMessages([buildInitialMessage(payload)]);
  }, [payload]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || isLoading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/dashboard/pnl-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          snapshotId: payload.snapshotId,
        }),
      });

      const data = (await response.json()) as PnlChatApiBody;
      if (!response.ok || !("ok" in data) || !data.ok) {
        const message =
          "error" in data
            ? typeof data.error === "string"
              ? data.error
              : data.error.message
            : "Failed to fetch P&L chat response";
        throw new Error(message);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.data.answer,
          citations: data.data.citations,
        },
      ]);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Unknown error";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Could not analyze wallet P&L right now: ${text}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className={`pnl-chat-card ${mode === "full" ? "full" : "mini"}`} data-testid={`pnl-chat-${mode}`}>
      <div className="pnl-chat-header">
        <div>
          <p className="wallet-panel-kicker">P&amp;L Chat</p>
          <h2>{mode === "full" ? "Talk to your wallet P&L" : "Talk to your P&L"}</h2>
          <p className="pnl-chat-subtitle">
            Ask where profit is concentrated, which category is winning, and what is dragging returns.
          </p>
        </div>
        <div className="pnl-chat-header-actions">
          <a
            href={popoutHref}
            target="_blank"
            rel="noreferrer"
            className="pnl-chat-popout"
            title="Open in new window"
            data-testid="pnl-chat-popout"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17L17 7" />
              <path d="M9 7h8v8" />
            </svg>
          </a>
          {onClose && (
            <button type="button" className="pnl-chat-close" onClick={onClose} aria-label="Close P&L chat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6L6 18" />
                <path d="M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="pnl-chat-context">
        <span>Wallet {payload.requestedWallet.slice(0, 6)}...{payload.requestedWallet.slice(-4)}</span>
        <span>{payload.summary.openPositions} positions</span>
        <span>{payload.analytics30d.tradeCount} trades in 30D</span>
        <span>{payload.categoryPerformance.length} categories</span>
      </div>

      <div className="pnl-chat-log" data-testid="pnl-chat-log">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`pnl-chat-message ${message.role === "user" ? "user" : "assistant"}`}
          >
            <p>{message.content}</p>
            {message.citations && message.citations.length > 0 && (
              <div className="pnl-chat-citations">
                {message.citations.slice(0, 3).map((citation) => (
                  <a key={citation.url} href={citation.url} target="_blank" rel="noreferrer">
                    {citation.title || citation.url}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="pnl-chat-message assistant">
            <p>Reading wallet P&amp;L context...</p>
          </div>
        )}
      </div>

      <div className="pnl-chat-suggestions">
        <button type="button" onClick={() => setInput("Where did I make the most profit?")}>
          Profit source
        </button>
        <button type="button" onClick={() => setInput("Which category should I avoid?")}>
          Avoid
        </button>
        <button type="button" onClick={() => setInput("Which similar markets match my wallet history?")}>
          Similar markets
        </button>
      </div>

      <form className="pnl-chat-form" onSubmit={onSubmit}>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about P&L, strongest categories, timing, or losing positions..."
          rows={mode === "full" ? 4 : 3}
          disabled={isLoading}
          data-testid="pnl-chat-input"
        />
        <button type="submit" disabled={isLoading || input.trim().length === 0} data-testid="pnl-chat-submit">
          {isLoading ? "Thinking..." : "Ask P&L chat"}
        </button>
      </form>
    </section>
  );
}

export function FloatingPnlChat({
  payload,
}: {
  payload: PolymarketWalletDashboardPayload;
}) {
  const [open, setOpen] = useState(false);
  const profitableCategory = useMemo(() => payload.categoryBreakdown[0]?.category ?? "wallet", [payload.categoryBreakdown]);

  return (
    <div className="pnl-chat-floating-shell">
      {open && (
        <div className="pnl-chat-flyout" data-testid="pnl-chat-flyout">
          <PnlChatPanel payload={payload} onClose={() => setOpen(false)} />
        </div>
      )}
      <button
        type="button"
        className="pnl-chat-launcher"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Open P&L chat"
        data-testid="pnl-chat-launcher"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="M7 14l4-4 3 3 5-7" />
        </svg>
        <span>{open ? "Close P&L chat" : `Ask about ${profitableCategory}`}</span>
      </button>
    </div>
  );
}

export function PnlChatStandalone({
  initialWalletAddress,
}: {
  initialWalletAddress: string;
}) {
  const [loading, setLoading] = useState(Boolean(initialWalletAddress));
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<PolymarketWalletDashboardPayload | null>(null);

  useEffect(() => {
    if (!initialWalletAddress) {
      setLoading(false);
      setPayload(null);
      setError("Load this page with a walletAddress query to chat about wallet P&L.");
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/dashboard/polymarket/wallet?walletAddress=${encodeURIComponent(initialWalletAddress)}`, {
          cache: "no-store",
        });
        const body = (await response.json()) as ApiResponse<PolymarketWalletDashboardPayload>;

        if (cancelled) return;
        if (!response.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to load wallet dashboard." : body.error.message);
        }

        setPayload(body.data);
      } catch (loadError) {
        if (cancelled) return;
        setPayload(null);
        setError(loadError instanceof Error ? loadError.message : "Unable to load wallet dashboard.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [initialWalletAddress]);

  if (loading) {
    return (
      <main className="wallet-dashboard-shell">
        <section className="wallet-loading-state">
          <div className="wallet-loading-grid">
            <div className="wallet-loading-card" />
            <div className="wallet-loading-card" />
          </div>
        </section>
      </main>
    );
  }

  if (error || !payload) {
    return (
      <main className="wallet-dashboard-shell">
        <section className="wallet-error-banner">
          <strong>P&amp;L chat unavailable.</strong> {error ?? "Wallet payload is missing."}
        </section>
      </main>
    );
  }

  return (
    <main className="wallet-dashboard-shell">
      <section className="pnl-chat-page-shell">
        <PnlChatPanel payload={payload} mode="full" />
      </section>
    </main>
  );
}
