import { NextResponse } from "next/server";
import {
  hasAiProvider,
  queryPerplexity,
  type PerplexityCitation,
} from "@/modules/ingestion/perplexity";

type BacktestRequest = {
  question?: string;
  market?: {
    id?: string;
    title?: string;
    category?: string;
    yesPrice?: number;
    noPrice?: number;
    volume?: number;
    expiresAt?: string;
  };
};

function fallbackAnswer(question: string, payload: NonNullable<BacktestRequest["market"]>): string {
  const yes = Number(payload.yesPrice ?? 0.5);
  const no = Number(payload.noPrice ?? 0.5);
  const edge = yes - no;
  const direction = edge >= 0 ? "YES" : "NO";

  return [
    `Quick backtest view for: ${payload.title || "market"}.`,
    `Current skew favors ${direction} by ${(Math.abs(edge) * 100).toFixed(1)} cents (${(yes * 100).toFixed(1)}c vs ${(no * 100).toFixed(1)}c).`,
    `Test this question: "${question}" across 3 windows (24h, 7d, 30d) and compare hit-rate before/after major news catalysts.`,
    "Track precision, max drawdown, and average holding time per signal to avoid overfitting.",
  ].join(" ");
}

function buildPrompt(question: string, payload: NonNullable<BacktestRequest["market"]>): string {
  return [
    `You are a prediction market quant assistant.`,
    `Market: ${payload.title || "unknown"}`,
    `Category: ${payload.category || "unknown"}`,
    `Market id: ${payload.id || "unknown"}`,
    `Yes price: ${payload.yesPrice ?? 0.5}`,
    `No price: ${payload.noPrice ?? 0.5}`,
    `Volume: ${payload.volume ?? 0}`,
    `Expires at: ${payload.expiresAt || "unknown"}`,
    `Question: ${question}`,
    "Return a concise answer with: (1) hypothesis, (2) backtest steps, (3) key metrics, (4) one risk warning.",
    "Use bullets and keep it practical.",
  ].join("\n");
}

export async function POST(request: Request) {
  let body: BacktestRequest;

  try {
    body = (await request.json()) as BacktestRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const question = body.question?.trim();
  const market = body.market;

  if (!question) {
    return NextResponse.json({ ok: false, error: "question is required" }, { status: 400 });
  }

  if (!market?.title) {
    return NextResponse.json({ ok: false, error: "market context is required" }, { status: 400 });
  }

  if (!hasAiProvider()) {
    return NextResponse.json({
      ok: true,
      data: {
        answer: fallbackAnswer(question, market),
        citations: [] as PerplexityCitation[],
        source: "fallback",
      },
    });
  }

  try {
    const prompt = buildPrompt(question, market);
    const response = await queryPerplexity(prompt, {
      model: "sonar",
      systemPrompt:
        "You provide high-signal trading analysis for prediction markets. Be specific, quantified, and risk-aware.",
      temperature: 0.2,
      returnCitations: true,
    });

    return NextResponse.json({
      ok: true,
      data: {
        answer: response.content,
        citations: response.citations,
        source: response.provider,
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      data: {
        answer: fallbackAnswer(question, market),
        citations: [] as PerplexityCitation[],
        source: "fallback",
      },
    });
  }
}
