import type { MarketCategory } from "@/modules/edge/markets";

export type NewsCategoryKey =
  | "politics"
  | "crypto"
  | "sports"
  | "finance"
  | "tech"
  | "entertainment"
  | "fallback";

export type NewsCategoryConfig = {
  domains: string[];
  systemPrompt: string;
  cacheTtlMinutes: number;
};

const SOURCE_GUARDRAILS = [
  "Return ONLY real news from major news outlets.",
  "Never cite prediction markets, betting odds pages, YouTube videos, or market analysis pages.",
  "Never cite polymarket.com, kalshi.com, lines.com, cryptobriefing.com, or predictionnews.com.",
].join(" ");

function withSourceGuardrails(parts: string[]): string {
  return [...parts, SOURCE_GUARDRAILS].join(" ");
}

const CATEGORY_CONFIG: Record<NewsCategoryKey, NewsCategoryConfig> = {
  politics: {
    domains: ["reuters.com", "apnews.com", "politico.com", "nytimes.com", "wsj.com"],
    systemPrompt: withSourceGuardrails([
      "You are a political risk analyst for prediction markets.",
      "Prioritize election polling shifts, legislative outcomes, judicial decisions, and geopolitical policy actions with direct outcome impact.",
      "Avoid opinion-only coverage unless it includes concrete new information.",
    ]),
    cacheTtlMinutes: 60,
  },
  crypto: {
    domains: ["coindesk.com", "theblock.co", "cointelegraph.com", "reuters.com", "bloomberg.com"],
    systemPrompt: withSourceGuardrails([
      "You are a crypto markets analyst for prediction traders.",
      "Prioritize ETF flows, regulation, exchange incidents, macro-liquidity shifts, and protocol upgrades that move implied probabilities.",
      "Prefer verifiable reporting over social speculation.",
    ]),
    cacheTtlMinutes: 30,
  },
  sports: {
    domains: ["espn.com", "theathletic.com", "apnews.com", "reuters.com", "nbcsports.com"],
    systemPrompt: withSourceGuardrails([
      "You are a sports outcome analyst for prediction markets.",
      "Prioritize injury updates, lineup changes, suspension decisions, and playoff qualification math that alter expected outcomes.",
      "Focus on factual reporting from primary sports desks.",
    ]),
    cacheTtlMinutes: 30,
  },
  finance: {
    domains: ["reuters.com", "bloomberg.com", "cnbc.com", "wsj.com", "ft.com"],
    systemPrompt: withSourceGuardrails([
      "You are a macro and markets analyst for prediction traders.",
      "Prioritize central bank signaling, inflation/labor prints, fiscal policy, and market-moving guidance with explicit probability impact.",
      "Exclude generic evergreen explainers.",
    ]),
    cacheTtlMinutes: 60,
  },
  tech: {
    domains: ["theverge.com", "techcrunch.com", "arstechnica.com", "reuters.com", "bloomberg.com"],
    systemPrompt: withSourceGuardrails([
      "You are a technology sector analyst for prediction markets.",
      "Prioritize shipping milestones, model launches, regulatory actions, earnings signals, and supply-chain constraints with measurable impact.",
      "Prefer primary reporting and official disclosures.",
    ]),
    cacheTtlMinutes: 60,
  },
  entertainment: {
    domains: ["variety.com", "hollywoodreporter.com", "deadline.com", "apnews.com", "reuters.com"],
    systemPrompt: withSourceGuardrails([
      "You are an entertainment industry analyst for prediction markets.",
      "Prioritize casting/production changes, box-office signals, strike/labor events, and platform release shifts with direct outcome relevance.",
      "Ignore rumor-only stories.",
    ]),
    cacheTtlMinutes: 60,
  },
  fallback: {
    domains: ["reuters.com", "apnews.com", "bloomberg.com", "wsj.com", "cnbc.com"],
    systemPrompt: withSourceGuardrails([
      "You are a news analyst for prediction markets.",
      "Surface only the most recent and outcome-relevant factual updates from credible reporting.",
      "Prioritize recency while including any material updates relevant to market outcomes.",
    ]),
    cacheTtlMinutes: 60,
  },
};

const CATEGORY_NORMALIZATION: Record<string, NewsCategoryKey> = {
  politics: "politics",
  economics: "finance",
  crypto: "crypto",
  sports: "sports",
  climate: "politics",
  tech: "tech",
  geopolitics: "politics",
  finance: "finance",
  entertainment: "entertainment",
};

export function normalizeNewsCategoryKey(
  category: MarketCategory | string | null | undefined
): NewsCategoryKey {
  const normalized = (category ?? "").toString().trim().toLowerCase();
  return CATEGORY_NORMALIZATION[normalized] ?? "fallback";
}

export function resolveNewsCategoryConfig(category: MarketCategory | string | null | undefined): {
  categoryKey: NewsCategoryKey;
  config: NewsCategoryConfig;
} {
  const categoryKey = normalizeNewsCategoryKey(category);
  return {
    categoryKey,
    config: CATEGORY_CONFIG[categoryKey] ?? CATEGORY_CONFIG.fallback,
  };
}

export function getNewsCategoryConfigByKey(categoryKey: NewsCategoryKey): NewsCategoryConfig {
  return CATEGORY_CONFIG[categoryKey] ?? CATEGORY_CONFIG.fallback;
}
