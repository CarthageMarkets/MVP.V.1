// --- News prompts ---

const MARKET_QUERY_OVERRIDES: Array<{ pattern: RegExp; query: string }> = [
  {
    pattern: /iran(ian)?\s+regime|regime\s+fall\s+.*iran/i,
    query:
      "Latest developments in Iran: military operations, protests, sanctions, government stability, leadership changes, diplomatic negotiations",
  },
  {
    pattern: /bitcoin|btc/i,
    query:
      "Latest Bitcoin developments: price movements, ETF flows, whale activity, macro risk, regulation, exchange incidents",
  },
];

const CATEGORY_TOPIC_FOCUS: Record<string, string> = {
  Politics: "elections, policy changes, polling shifts, leadership moves, legal rulings",
  Economics: "inflation, central bank policy, labor data, GDP, fiscal policy, recession signals",
  Crypto: "price drivers, ETF flows, regulation, exchange events, protocol updates, liquidity trends",
  Sports: "injuries, lineup changes, suspensions, coaching changes, qualification scenarios, tournament updates",
  Climate: "weather events, policy changes, emissions data, energy transition milestones",
  Tech: "product launches, earnings, regulation, supply chain constraints, model releases",
  Geopolitics: "military operations, protests, sanctions, diplomacy, leadership stability",
};

function normalizeMarketSubject(marketTitle: string): string {
  return marketTitle
    .replace(/\?/g, "")
    .replace(/^(will|can|could|should|would|is|are|does|do|did)\s+/i, "")
    .replace(/\b(by|before|after|on)\b\s+[^,.;]+$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildMarketTopicQuery(marketTitle: string, category: string): string {
  for (const override of MARKET_QUERY_OVERRIDES) {
    if (override.pattern.test(marketTitle)) {
      return override.query;
    }
  }

  const subject = normalizeMarketSubject(marketTitle) || marketTitle;
  const focus = CATEGORY_TOPIC_FOCUS[category] ?? "key developments, material updates, and outcome-relevant events";

  return `Latest developments related to ${subject}: ${focus}`;
}

export function marketNewsPrompt(marketTitle: string, category: string): string {
  const topicQuery = buildMarketTopicQuery(marketTitle, category);

  return [
    `Prediction market context: "${marketTitle}" (category: ${category}).`,
    `Search objective: ${topicQuery}.`,
    "Do not search for or cite prediction market pages, betting odds pages, or articles about market pricing.",
    "Return 3-5 real news articles from credible outlets.",
    "For each item include: title, source, url, snippet, sentiment (positive/negative/neutral), publishedAt (ISO string).",
  ].join("\n");
}

export function categoryNewsPrompt(category: string): string {
  const topicMap: Record<string, string> = {
    Politics: "US and global political events, elections, policy changes, and government actions",
    Economics: "Federal Reserve decisions, inflation data, jobs reports, GDP, and macroeconomic indicators",
    Crypto: "Bitcoin, Ethereum, crypto regulation, ETF flows, DeFi, and blockchain developments",
    Sports: "Major sports outcomes, playoffs, championships, and player news",
    Climate: "Climate policy, extreme weather events, energy transition, and environmental regulation",
    Tech: "AI developments, tech earnings, product launches, antitrust, and industry shifts",
    Geopolitics: "International conflicts, trade tensions, sanctions, diplomacy, and geopolitical risk",
  };

  const topic = topicMap[category] ?? category;

  return [
    `Find the 5 most important news stories from the last 24 hours related to: ${topic}.`,
    `These are for prediction market traders who need to understand how current events affect market outcomes.`,
    `For each article, include: title, source, a 1-2 sentence summary focused on market impact, and sentiment (positive/negative/neutral).`,
  ].join("\n");
}

// --- Sentiment prompts ---

export function marketSentimentPrompt(marketTitle: string): string {
  return [
    `Analyze the current public sentiment around: "${marketTitle}".`,
    `Look at social media (Twitter/X, Reddit), news coverage, and expert opinions from the last 72 hours.`,
    `Rate the overall sentiment on a scale from -1 (strongly bearish / "No" likely) to +1 (strongly bullish / "Yes" likely).`,
    `Provide the score, a label (Bearish/Neutral/Bullish), a 1-sentence summary, and breakdown by source.`,
  ].join("\n");
}

// --- Research prompts ---

export function marketResearchPrompt(marketTitle: string, category: string): string {
  return [
    `Provide a brief research analysis on the prediction market: "${marketTitle}" (category: ${category}).`,
    `Cover:`,
    `1. Key factors that will determine the outcome`,
    `2. Recent developments that shift probability`,
    `3. What data or events to watch next`,
    `Keep it factual and concise. Cite specific data points, polls, or statistics where available.`,
  ].join("\n");
}

export function comparatorResearchPrompt(
  marketTitle: string,
  kalshiPrice: number,
  polymarketPrice: number
): string {
  return [
    `Compare pricing for this prediction market across venues:`,
    `Market: "${marketTitle}"`,
    `Kalshi "Yes" price: ${(kalshiPrice * 100).toFixed(0)}¢`,
    `Polymarket "Yes" price: ${(polymarketPrice * 100).toFixed(0)}¢`,
    `Price spread: ${Math.abs((kalshiPrice - polymarketPrice) * 100).toFixed(1)}¢`,
    ``,
    `Analyze: Is this spread significant? What might explain the difference?`,
    `Consider liquidity, fee structures, user base demographics, and any platform-specific factors.`,
  ].join("\n");
}
