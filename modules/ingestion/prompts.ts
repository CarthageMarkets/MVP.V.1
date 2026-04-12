// --- News prompts ---

export function marketNewsPrompt(marketTitle: string, category: string): string {
  return [
    `Find the 3-5 most recent and relevant news articles about: "${marketTitle}".`,
    `Category: ${category}.`,
    `Focus on events from the last 48 hours that would directly affect the outcome of this prediction market.`,
    `Include the source name, article title, a 1-2 sentence summary, and whether the sentiment is positive, negative, or neutral for the "Yes" outcome.`,
    `Prioritize Reuters, AP, Bloomberg, WSJ, CNBC, Politico, CoinDesk, and other tier-1 sources.`,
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
