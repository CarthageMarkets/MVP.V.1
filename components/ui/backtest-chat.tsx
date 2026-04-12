"use client";

import { useState } from "react";

type MarketChatContext = {
  id: string;
  title: string;
  category: string;
  yesPrice: number;
  noPrice: number;
  volume: number;
  expiresAt: string;
};

type Citation = {
  url: string;
  title?: string;
};

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
  citations?: Citation[];
};

export function BacktestChat({ market }: { market: MarketChatContext }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Ask a backtesting question. Example: what signals would have predicted this market move in the last 7 days?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || isLoading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/edge/backtest-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, market }),
      });

      const data = await response.json();
      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || "Failed to fetch backtest response");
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
          content: `Could not run backtest right now: ${text}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="backtest-chat">
      <h3>Backtest Chat</h3>

      <div className="backtest-chat-log">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`backtest-chat-message ${message.role === "user" ? "user" : "assistant"}`}
          >
            <p>{message.content}</p>
            {message.citations && message.citations.length > 0 && (
              <div className="backtest-chat-citations">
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
          <div className="backtest-chat-message assistant">
            <p>Running backtest reasoning...</p>
          </div>
        )}
      </div>

      <form className="backtest-chat-form" onSubmit={onSubmit}>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about edge, probability shifts, scenario paths, or position sizing..."
          rows={3}
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || input.trim().length === 0}>
          {isLoading ? "Thinking..." : "Ask"}
        </button>
      </form>
    </div>
  );
}
