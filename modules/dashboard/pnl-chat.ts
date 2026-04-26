import {
  hasAiProvider,
  queryPerplexity,
  type PerplexityCitation,
} from "@/modules/ingestion/perplexity";
import type {
  PolymarketWalletCategoryBreakdown,
  PolymarketWalletDashboardPayload,
  PolymarketWalletPosition,
} from "@/modules/shared/types";

export type PnlChatResponse = {
  answer: string;
  citations: PerplexityCitation[];
  source: "ai" | "fallback";
};

function formatCurrency(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
    minimumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  })}`;
}

function formatDate(value: string | null): string {
  if (!value) return "no dated P&L point available";
  return new Date(value).toLocaleString();
}

function topCategoryByPnl(
  categories: PolymarketWalletCategoryBreakdown[]
): PolymarketWalletCategoryBreakdown | null {
  if (categories.length === 0) return null;
  return [...categories].sort((a, b) => b.totalPnl - a.totalPnl)[0] ?? null;
}

function bottomCategoryByPnl(
  categories: PolymarketWalletCategoryBreakdown[]
): PolymarketWalletCategoryBreakdown | null {
  if (categories.length === 0) return null;
  return [...categories].sort((a, b) => a.totalPnl - b.totalPnl)[0] ?? null;
}

function bestPositionByPnl(
  positions: PolymarketWalletPosition[]
): PolymarketWalletPosition | null {
  if (positions.length === 0) return null;
  return [...positions].sort((a, b) => b.totalPnl - a.totalPnl)[0] ?? null;
}

function mostRecentProfitablePosition(
  positions: PolymarketWalletPosition[]
): PolymarketWalletPosition | null {
  return [...positions]
    .filter((position) => position.totalPnl > 0 && position.updatedAt)
    .sort((a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime())[0] ?? null;
}

function buildFallbackAnswer(
  question: string,
  snapshot: PolymarketWalletDashboardPayload
): string {
  const bestCategory = topCategoryByPnl(snapshot.categoryBreakdown);
  const worstCategory = bottomCategoryByPnl(snapshot.categoryBreakdown);
  const bestPosition = bestPositionByPnl(snapshot.positions);
  const recentProfit = mostRecentProfitablePosition(snapshot.positions);

  const lines = [
    `Wallet ${snapshot.requestedWallet} shows ${formatCurrency(snapshot.summary.totalPnl)} marked P&L across ${snapshot.summary.openPositions} open positions and ${snapshot.analytics30d.tradeCount} trades in the last 30 days.`,
  ];

  if (snapshot.analytics30d.bestCategory) {
    const category = snapshot.categoryPerformance.find(
      (item) => item.category === snapshot.analytics30d.bestCategory
    );
    lines.push(
      `${snapshot.analytics30d.bestCategory} is the strongest 30-day theme by current marked P&L${category ? ` (${formatCurrency(category.totalPnl)} P&L on ${formatCurrency(category.volume)} of recent volume)` : ""}.`
    );
  } else if (bestCategory) {
    lines.push(
      `Your strongest category right now is ${bestCategory.category}, contributing ${formatCurrency(bestCategory.totalPnl)} on ${formatCurrency(bestCategory.notionalValue)} of notional.`
    );
  }

  if (worstCategory && worstCategory.totalPnl < 0) {
    lines.push(
      `The weakest category is ${worstCategory.category}, sitting at ${formatCurrency(worstCategory.totalPnl)}.`
    );
  }

  if (bestPosition) {
    lines.push(
      `The best-marked position is "${bestPosition.title}" (${bestPosition.category}) at ${formatCurrency(bestPosition.totalPnl)} total P&L.`
    );
  }

  if (recentProfit) {
    lines.push(
      `The most recent profitable position update in this snapshot is "${recentProfit.title}" at ${formatDate(recentProfit.updatedAt)}.`
    );
  } else {
    lines.push(
      "This snapshot does not include a profitable position with a usable timestamp, so I can tell you where profit sits now but not the exact historical moment it was first earned."
    );
  }

  const normalizedQuestion = question.toLowerCase();
  if (normalizedQuestion.includes("category")) {
    lines.push("If you want, ask me to rank all categories by profit or explain whether the wallet is concentrated too heavily in one theme.");
  } else if (normalizedQuestion.includes("avoid") && worstCategory) {
    lines.push(`${worstCategory.category} is the category to review most carefully because it has the weakest marked P&L in this snapshot.`);
  } else if (normalizedQuestion.includes("similar") || normalizedQuestion.includes("recommend")) {
    const names = snapshot.recommendedMarkets.slice(0, 3).map((market) => market.title);
    lines.push(names.length > 0 ? `Similar markets to review: ${names.join("; ")}.` : "No similar live markets were available for the wallet's strongest categories.");
  } else if (normalizedQuestion.includes("when")) {
    lines.push("This dashboard is snapshot-based, so the timing answer comes from the latest profitable position update rather than a full realized-P&L timeline.");
  } else {
    lines.push("Ask follow-ups like: which category made me the most, what is dragging P&L, or which position is carrying the wallet.");
  }

  return lines.join(" ");
}

function buildPrompt(
  question: string,
  snapshot: PolymarketWalletDashboardPayload
): string {
  return [
    "You are a Polymarket P&L analyst.",
    "Answer only from the provided wallet snapshot.",
    "If the user asks when they made the most profit, be explicit that this is a snapshot and timing is based on the latest profitable position timestamp available.",
    `Wallet: ${snapshot.requestedWallet}`,
    `Resolved wallet: ${snapshot.resolvedWallet}`,
    `Total P&L: ${snapshot.summary.totalPnl}`,
    `Cash P&L: ${snapshot.summary.cashPnl}`,
    `Realized P&L: ${snapshot.summary.realizedPnl}`,
    `Open positions: ${snapshot.summary.openPositions}`,
    `Recent trade count: ${snapshot.summary.recentTradeCount}`,
    `30-day analytics: ${JSON.stringify(snapshot.analytics30d)}`,
    `Last updated: ${snapshot.summary.lastUpdated ?? "unknown"}`,
    `Category performance: ${JSON.stringify(snapshot.categoryPerformance.slice(0, 8))}`,
    `Top positions: ${JSON.stringify(snapshot.positions.slice(0, 8))}`,
    `Recent trades: ${JSON.stringify(snapshot.recentTrades.slice(0, 10))}`,
    `Recommended markets: ${JSON.stringify(snapshot.recommendedMarkets.slice(0, 6))}`,
    `User question: ${question}`,
    "Return a concise answer with direct findings first, then 1-2 next-step suggestions.",
  ].join("\n");
}

export async function answerPnlChat(
  question: string,
  snapshot: PolymarketWalletDashboardPayload
): Promise<PnlChatResponse> {
  if (!hasAiProvider()) {
    return {
      answer: buildFallbackAnswer(question, snapshot),
      citations: [],
      source: "fallback",
    };
  }

  try {
    const response = await queryPerplexity(buildPrompt(question, snapshot), {
      model: "sonar",
      systemPrompt:
        "You analyze wallet P&L snapshots for prediction-market traders. Stay grounded in the provided data, avoid inventing missing history, and be clear about uncertainty.",
      temperature: 0.1,
      returnCitations: true,
    });

    return {
      answer: response.content || buildFallbackAnswer(question, snapshot),
      citations: response.citations,
      source: "ai",
    };
  } catch {
    return {
      answer: buildFallbackAnswer(question, snapshot),
      citations: [],
      source: "fallback",
    };
  }
}

export const __internal = {
  bestPositionByPnl,
  bottomCategoryByPnl,
  buildFallbackAnswer,
  buildPrompt,
  mostRecentProfitablePosition,
  topCategoryByPnl,
};
