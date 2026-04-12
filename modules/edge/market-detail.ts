import type { Exchange, Market } from "./markets";
import { getMarkets, inferCategoryFromText } from "./markets";
import { getLivePolymarketEdgeMarkets } from "./live-polymarket";
import { fetchMarketNews, fetchMarketSentiment } from "@/modules/ingestion/perplexity";
import { marketNewsPrompt, marketSentimentPrompt } from "@/modules/ingestion/prompts";

// --- Position types ---

export type UserPosition = {
  exchange: Exchange;
  side: "yes" | "no";
  contracts: number;
  avgPrice: number;
  currentPrice: number;
  invested: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
};

export type MarketPositions = {
  kalshi: UserPosition | null;
  polymarket: UserPosition | null;
  totalInvested: number;
  totalPnl: number;
};

// --- Sentiment types ---

export type SentimentSource = "twitter" | "news" | "reddit" | "aggregated";

export type SentimentData = {
  score: number; // -1 to 1
  label: "Bearish" | "Neutral" | "Bullish";
  confidence: number;
  sources: {
    source: SentimentSource;
    score: number;
    sampleSize: number;
  }[];
  updatedAt: string;
};

// --- News types ---

export type NewsArticle = {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  sentiment: "positive" | "negative" | "neutral";
  snippet: string;
};

// --- Price history ---

export type PricePoint = {
  timestamp: string;
  yesPrice: number;
  volume: number;
};

// --- Full market detail ---

export type MarketDetail = {
  market: Market;
  positions: MarketPositions;
  sentiment: SentimentData;
  news: NewsArticle[];
  priceHistory: PricePoint[];
};

// --- Stub data generators ---

function getStubPositions(marketId: string): MarketPositions {
  const positionMap: Record<string, MarketPositions> = {
    "k-001": {
      kalshi: {
        exchange: "kalshi",
        side: "yes",
        contracts: 250,
        avgPrice: 0.42,
        currentPrice: 0.47,
        invested: 105,
        currentValue: 117.5,
        pnl: 12.5,
        pnlPercent: 11.9,
      },
      polymarket: {
        exchange: "polymarket",
        side: "yes",
        contracts: 180,
        avgPrice: 0.44,
        currentPrice: 0.46,
        invested: 79.2,
        currentValue: 82.8,
        pnl: 3.6,
        pnlPercent: 4.5,
      },
      totalInvested: 184.2,
      totalPnl: 16.1,
    },
    "k-002": {
      kalshi: {
        exchange: "kalshi",
        side: "yes",
        contracts: 500,
        avgPrice: 0.55,
        currentPrice: 0.62,
        invested: 275,
        currentValue: 310,
        pnl: 35,
        pnlPercent: 12.7,
      },
      polymarket: null,
      totalInvested: 275,
      totalPnl: 35,
    },
    "k-003": {
      kalshi: {
        exchange: "kalshi",
        side: "no",
        contracts: 300,
        avgPrice: 0.55,
        currentPrice: 0.59,
        invested: 165,
        currentValue: 177,
        pnl: 12,
        pnlPercent: 7.3,
      },
      polymarket: {
        exchange: "polymarket",
        side: "no",
        contracts: 200,
        avgPrice: 0.52,
        currentPrice: 0.58,
        invested: 104,
        currentValue: 116,
        pnl: 12,
        pnlPercent: 11.5,
      },
      totalInvested: 269,
      totalPnl: 24,
    },
    "p-001": {
      kalshi: null,
      polymarket: {
        exchange: "polymarket",
        side: "yes",
        contracts: 400,
        avgPrice: 0.48,
        currentPrice: 0.52,
        invested: 192,
        currentValue: 208,
        pnl: 16,
        pnlPercent: 8.3,
      },
      totalInvested: 192,
      totalPnl: 16,
    },
    "p-002": {
      kalshi: {
        exchange: "kalshi",
        side: "yes",
        contracts: 150,
        avgPrice: 0.18,
        currentPrice: 0.23,
        invested: 27,
        currentValue: 34.5,
        pnl: 7.5,
        pnlPercent: 27.8,
      },
      polymarket: {
        exchange: "polymarket",
        side: "yes",
        contracts: 350,
        avgPrice: 0.20,
        currentPrice: 0.23,
        invested: 70,
        currentValue: 80.5,
        pnl: 10.5,
        pnlPercent: 15.0,
      },
      totalInvested: 97,
      totalPnl: 18,
    },
  };

  return (
    positionMap[marketId] ?? {
      kalshi: null,
      polymarket: null,
      totalInvested: 0,
      totalPnl: 0,
    }
  );
}

function getStubSentiment(marketId: string): SentimentData {
  const sentimentMap: Record<string, SentimentData> = {
    "k-001": {
      score: 0.35,
      label: "Bullish",
      confidence: 0.72,
      sources: [
        { source: "twitter", score: 0.42, sampleSize: 12400 },
        { source: "news", score: 0.28, sampleSize: 84 },
        { source: "reddit", score: 0.31, sampleSize: 3200 },
      ],
      updatedAt: "2026-04-09T08:00:00Z",
    },
    "k-002": {
      score: 0.55,
      label: "Bullish",
      confidence: 0.81,
      sources: [
        { source: "twitter", score: 0.60, sampleSize: 8900 },
        { source: "news", score: 0.52, sampleSize: 120 },
        { source: "reddit", score: 0.48, sampleSize: 1800 },
      ],
      updatedAt: "2026-04-09T07:30:00Z",
    },
    "k-003": {
      score: -0.15,
      label: "Neutral",
      confidence: 0.58,
      sources: [
        { source: "twitter", score: -0.20, sampleSize: 15600 },
        { source: "news", score: -0.08, sampleSize: 62 },
        { source: "reddit", score: -0.18, sampleSize: 5400 },
      ],
      updatedAt: "2026-04-09T08:15:00Z",
    },
    "p-001": {
      score: 0.28,
      label: "Bullish",
      confidence: 0.69,
      sources: [
        { source: "twitter", score: 0.32, sampleSize: 18200 },
        { source: "news", score: 0.22, sampleSize: 95 },
        { source: "reddit", score: 0.30, sampleSize: 4100 },
      ],
      updatedAt: "2026-04-09T07:45:00Z",
    },
    "p-004": {
      score: 0.65,
      label: "Bullish",
      confidence: 0.88,
      sources: [
        { source: "twitter", score: 0.72, sampleSize: 24500 },
        { source: "news", score: 0.58, sampleSize: 210 },
        { source: "reddit", score: 0.61, sampleSize: 8900 },
      ],
      updatedAt: "2026-04-09T08:30:00Z",
    },
  };

  return (
    sentimentMap[marketId] ?? {
      score: 0.05,
      label: "Neutral",
      confidence: 0.45,
      sources: [
        { source: "twitter", score: 0.08, sampleSize: 2100 },
        { source: "news", score: 0.02, sampleSize: 15 },
        { source: "reddit", score: 0.04, sampleSize: 800 },
      ],
      updatedAt: "2026-04-09T06:00:00Z",
    }
  );
}

function getStubNews(category: string): NewsArticle[] {
  const newsPool: Record<string, NewsArticle[]> = {
    Politics: [
      {
        id: "n-1",
        title: "Latest polling shows tight race in key swing states",
        source: "Reuters",
        url: "#",
        publishedAt: "2026-04-09T06:30:00Z",
        sentiment: "neutral",
        snippet: "New polling data from Quinnipiac shows margins within 2 points across six battleground states.",
      },
      {
        id: "n-2",
        title: "Campaign fundraising hits record Q1 numbers",
        source: "AP News",
        url: "#",
        publishedAt: "2026-04-08T18:00:00Z",
        sentiment: "positive",
        snippet: "Both major party candidates reported unprecedented fundraising totals for the first quarter.",
      },
      {
        id: "n-3",
        title: "New policy proposal could shift voter sentiment",
        source: "Politico",
        url: "#",
        publishedAt: "2026-04-08T14:20:00Z",
        sentiment: "neutral",
        snippet: "A bipartisan infrastructure bill gains traction among moderate voters in recent focus groups.",
      },
    ],
    Economics: [
      {
        id: "n-4",
        title: "Fed officials signal openness to rate adjustment",
        source: "Bloomberg",
        url: "#",
        publishedAt: "2026-04-09T07:00:00Z",
        sentiment: "positive",
        snippet: "Multiple FOMC members indicated data dependency could support a June rate decision.",
      },
      {
        id: "n-5",
        title: "Jobs report exceeds expectations with 280K additions",
        source: "CNBC",
        url: "#",
        publishedAt: "2026-04-08T13:30:00Z",
        sentiment: "positive",
        snippet: "Non-farm payrolls came in stronger than the 210K consensus, with wage growth moderating.",
      },
      {
        id: "n-6",
        title: "Consumer confidence dips amid tariff uncertainty",
        source: "WSJ",
        url: "#",
        publishedAt: "2026-04-07T20:00:00Z",
        sentiment: "negative",
        snippet: "The Conference Board index fell 3.2 points as trade tensions weigh on business outlook.",
      },
    ],
    Crypto: [
      {
        id: "n-7",
        title: "Bitcoin ETF inflows hit $1.2B in single day",
        source: "CoinDesk",
        url: "#",
        publishedAt: "2026-04-09T05:45:00Z",
        sentiment: "positive",
        snippet: "Institutional demand continues to drive record inflows into spot Bitcoin ETF products.",
      },
      {
        id: "n-8",
        title: "Ethereum upgrade timeline confirmed for Q3",
        source: "The Block",
        url: "#",
        publishedAt: "2026-04-08T22:00:00Z",
        sentiment: "positive",
        snippet: "Core developers finalized the Pectra upgrade schedule during the latest ACD call.",
      },
      {
        id: "n-9",
        title: "Regulatory clarity expected from SEC by summer",
        source: "Bloomberg",
        url: "#",
        publishedAt: "2026-04-08T16:00:00Z",
        sentiment: "neutral",
        snippet: "New SEC commissioners signal intent to provide clearer guidelines for digital asset classification.",
      },
    ],
  };

  return newsPool[category] ?? [
    {
      id: "n-default",
      title: "Market activity continues across prediction platforms",
      source: "TradeFox",
      url: "#",
      publishedAt: "2026-04-09T06:00:00Z",
      sentiment: "neutral",
      snippet: "Trading volumes remain steady as participants await upcoming catalyst events.",
    },
  ];
}

function getStubPriceHistory(): PricePoint[] {
  return [
    { timestamp: "2026-03-10", yesPrice: 0.38, volume: 420000 },
    { timestamp: "2026-03-12", yesPrice: 0.40, volume: 510000 },
    { timestamp: "2026-03-14", yesPrice: 0.39, volume: 380000 },
    { timestamp: "2026-03-17", yesPrice: 0.42, volume: 620000 },
    { timestamp: "2026-03-19", yesPrice: 0.44, volume: 780000 },
    { timestamp: "2026-03-21", yesPrice: 0.43, volume: 550000 },
    { timestamp: "2026-03-24", yesPrice: 0.45, volume: 690000 },
    { timestamp: "2026-03-26", yesPrice: 0.46, volume: 720000 },
    { timestamp: "2026-03-28", yesPrice: 0.44, volume: 480000 },
    { timestamp: "2026-03-31", yesPrice: 0.47, volume: 830000 },
    { timestamp: "2026-04-02", yesPrice: 0.48, volume: 910000 },
    { timestamp: "2026-04-04", yesPrice: 0.46, volume: 670000 },
    { timestamp: "2026-04-07", yesPrice: 0.49, volume: 1020000 },
    { timestamp: "2026-04-09", yesPrice: 0.47, volume: 880000 },
  ];
}

async function getLiveNews(market: Market): Promise<NewsArticle[]> {
  if (!process.env.PERPLEXITY_API_KEY) {
    return getStubNews(market.category);
  }

  try {
    const prompt = marketNewsPrompt(market.title, market.category);
    const articles = await fetchMarketNews(market.title, market.category, prompt);
    return articles.map((a, i) => ({
      id: `pplx-${i}`,
      title: a.title,
      source: a.source,
      url: a.url,
      publishedAt: a.publishedAt,
      sentiment: a.sentiment,
      snippet: a.snippet,
    }));
  } catch {
    return getStubNews(market.category);
  }
}

async function getLiveSentiment(market: Market): Promise<SentimentData> {
  if (!process.env.PERPLEXITY_API_KEY) {
    return getStubSentiment(market.id);
  }

  try {
    const prompt = marketSentimentPrompt(market.title);
    const result = await fetchMarketSentiment(market.title, prompt);
    return {
      score: result.score,
      label: result.label,
      confidence: Math.abs(result.score) * 0.8 + 0.2, // convert score magnitude to confidence
      sources: result.sources.map((s) => ({
        source: s.name.toLowerCase() as SentimentSource,
        score: s.sentiment === "bullish" ? 0.3 : s.sentiment === "bearish" ? -0.3 : 0,
        sampleSize: 0,
      })),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return getStubSentiment(market.id);
  }
}

async function getLivePolymarketById(marketId: string): Promise<Market | null> {
  try {
    const liveMarkets = await getLivePolymarketEdgeMarkets({ limit: 200 });
    const normalizedId = marketId.startsWith("poly-") ? marketId : `poly-${marketId}`;
    const match = liveMarkets.find((market) => market.id === normalizedId);
    if (!match) return null;
    return {
      ...match,
      category: inferCategoryFromText(`${match.title} ${match.event} ${match.category}`),
    };
  } catch {
    return null;
  }
}

async function resolveMarket(marketId: string): Promise<Market | null> {
  const allMarkets = getMarkets();
  const fromStub = allMarkets.find((market) => market.id === marketId);
  if (fromStub) return fromStub;

  if (marketId.startsWith("poly-")) {
    return getLivePolymarketById(marketId);
  }

  return null;
}

export async function getMarketDetail(marketId: string): Promise<MarketDetail | null> {
  const market = await resolveMarket(marketId);

  if (!market) return null;

  const [news, sentiment] = await Promise.all([
    getLiveNews(market),
    getLiveSentiment(market),
  ]);

  return {
    market,
    positions: getStubPositions(marketId),
    sentiment,
    news,
    priceHistory: getStubPriceHistory(),
  };
}
