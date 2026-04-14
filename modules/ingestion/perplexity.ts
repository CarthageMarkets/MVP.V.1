const PERPLEXITY_BASE = "https://api.perplexity.ai";
const OPENROUTER_BASE = "https://openrouter.ai/api/v1";
const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4o-mini";

export type PerplexityModel = "sonar" | "sonar-pro" | "sonar-reasoning";
export type AiProvider = "perplexity" | "openrouter";

export type PerplexityCitation = {
  url: string;
  title?: string;
};

export type PerplexityResponse = {
  id: string;
  model: string;
  content: string;
  citations: PerplexityCitation[];
  provider: AiProvider;
};

export type PerplexityNewsItem = {
  title: string;
  source: string;
  url: string;
  snippet: string;
  sentiment: "positive" | "negative" | "neutral";
  publishedAt: string;
};

export type PerplexitySentiment = {
  score: number; // -1 to 1
  label: "Bearish" | "Neutral" | "Bullish";
  summary: string;
  sources: { name: string; sentiment: string }[];
};

function getPerplexityApiKey(): string | null {
  const key = process.env.PERPLEXITY_API_KEY?.trim();
  return key ? key : null;
}

function getOpenRouterApiKey(): string | null {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  return key ? key : null;
}

export function getPreferredAiProvider(): AiProvider | null {
  if (getPerplexityApiKey()) return "perplexity";
  if (getOpenRouterApiKey()) return "openrouter";
  return null;
}

export function hasAiProvider(): boolean {
  return getPreferredAiProvider() !== null;
}

function parseCitations(raw: unknown): PerplexityCitation[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((entry) => {
      if (typeof entry === "string") {
        return { url: entry };
      }

      if (entry && typeof entry === "object") {
        const value = entry as Record<string, unknown>;
        const url = typeof value.url === "string" ? value.url : "";
        const title = typeof value.title === "string" ? value.title : undefined;
        if (url) {
          return { url, title };
        }
      }

      return null;
    })
    .filter((entry): entry is PerplexityCitation => Boolean(entry));
}

function parseOpenRouterContent(content: unknown): string {
  if (typeof content === "string") return content;

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (!part || typeof part !== "object") return "";
        const typed = part as Record<string, unknown>;
        return typeof typed.text === "string" ? typed.text : "";
      })
      .join("\n")
      .trim();
  }

  return "";
}

async function queryViaPerplexity(
  prompt: string,
  options: {
    model?: string;
    systemPrompt?: string;
    temperature?: number;
    returnCitations?: boolean;
    searchDomainFilter?: string[];
  },
  apiKey: string
): Promise<PerplexityResponse> {
  const model = options.model ?? "sonar";

  const body: Record<string, unknown> = {
    model,
    messages: [
      ...(options.systemPrompt
        ? [{ role: "system", content: options.systemPrompt }]
        : []),
      { role: "user", content: prompt },
    ],
    temperature: options.temperature ?? 0.2,
    return_citations: options.returnCitations ?? true,
  };

  if (Array.isArray(options.searchDomainFilter) && options.searchDomainFilter.length > 0) {
    body.search_domain_filter = options.searchDomainFilter;
  }

  const res = await fetch(`${PERPLEXITY_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Perplexity API ${res.status}: ${text}`);
  }

  const data = await res.json();
  const choice = data.choices?.[0];

  return {
    id: data.id,
    model: data.model,
    content: choice?.message?.content ?? "",
    citations: parseCitations(data.citations),
    provider: "perplexity",
  };
}

async function queryViaOpenRouter(
  prompt: string,
  options: {
    model?: string;
    systemPrompt?: string;
    temperature?: number;
    searchDomainFilter?: string[];
  },
  apiKey: string
): Promise<PerplexityResponse> {
  const model = options.model ?? process.env.OPENROUTER_MODEL ?? DEFAULT_OPENROUTER_MODEL;

  const body: Record<string, unknown> = {
    model,
    messages: [
      ...(options.systemPrompt
        ? [{ role: "system", content: options.systemPrompt }]
        : []),
      { role: "user", content: prompt },
    ],
    temperature: options.temperature ?? 0.2,
  };
  if (Array.isArray(options.searchDomainFilter) && options.searchDomainFilter.length > 0) {
    body.search_domain_filter = options.searchDomainFilter;
  }
  console.info("[openrouter] outbound payload:", JSON.stringify(body));

  const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter API ${res.status}: ${text}`);
  }

  const data = await res.json();
  console.info("[openrouter] raw response:", JSON.stringify(data));
  const choice = data.choices?.[0];

  return {
    id: typeof data.id === "string" ? data.id : `openrouter-${Date.now()}`,
    model: typeof data.model === "string" ? data.model : model,
    content: parseOpenRouterContent(choice?.message?.content),
    citations: [],
    provider: "openrouter",
  };
}

export async function queryPerplexity(
  prompt: string,
  options: {
    model?: PerplexityModel | string;
    systemPrompt?: string;
    temperature?: number;
    returnCitations?: boolean;
    searchDomainFilter?: string[];
  } = {}
): Promise<PerplexityResponse> {
  const perplexityApiKey = getPerplexityApiKey();

  if (perplexityApiKey) {
    return queryViaPerplexity(
      prompt,
      {
        model: options.model,
        systemPrompt: options.systemPrompt,
        temperature: options.temperature,
        returnCitations: options.returnCitations,
        searchDomainFilter: options.searchDomainFilter,
      },
      perplexityApiKey
    );
  }

  const openRouterApiKey = getOpenRouterApiKey();
  if (openRouterApiKey) {
    const requestedModel = typeof options.model === "string" ? options.model : undefined;
    const openRouterCompatibleModel =
      requestedModel &&
      !["sonar", "sonar-pro", "sonar-reasoning"].includes(requestedModel)
        ? requestedModel
        : undefined;

    return queryViaOpenRouter(
      prompt,
      {
        model: openRouterCompatibleModel,
        systemPrompt: options.systemPrompt,
        temperature: options.temperature,
        searchDomainFilter: options.searchDomainFilter,
      },
      openRouterApiKey
    );
  }

  throw new Error("No inference provider configured. Set PERPLEXITY_API_KEY or OPENROUTER_API_KEY.");
}

// --- Structured fetchers ---

export type FetchMarketNewsOptions = {
  domains?: string[];
  systemPromptOverride?: string;
};

export type FetchMarketNewsResult = {
  articles: PerplexityNewsItem[];
  citations: PerplexityCitation[];
  pulledAt: string;
  provider: AiProvider;
};

export async function fetchMarketNews(
  marketTitle: string,
  category: string,
  prompt: string,
  options: FetchMarketNewsOptions = {}
): Promise<FetchMarketNewsResult> {
  const pulledAt = new Date().toISOString();
  const provider = getPreferredAiProvider();
  const promptWithProviderHints =
    provider === "openrouter" && Array.isArray(options.domains) && options.domains.length > 0
      ? `${prompt}\nPrefer sourcing only from these domains: ${options.domains.join(", ")}.`
      : prompt;

  const systemPrompt =
    options.systemPromptOverride ??
    [
      "You are a financial news analyst for prediction markets.",
      "Return ONLY valid JSON — an array of objects with fields: title, source, url, snippet, sentiment (positive/negative/neutral), publishedAt (ISO string).",
      "Return 3-5 articles. No markdown, no explanation, just the JSON array.",
      `Category context: ${category}.`,
    ].join(" ");

  const res = await queryPerplexity(promptWithProviderHints, {
    model: "sonar",
    systemPrompt,
    temperature: 0.1,
    returnCitations: true,
    searchDomainFilter: options.domains,
  });

  try {
    const raw = res.content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const articles = JSON.parse(raw) as PerplexityNewsItem[];
    return {
      pulledAt,
      citations: res.citations,
      provider: res.provider,
      articles: articles.map((a) => ({
        title: a.title || marketTitle,
        source: a.source || "Unknown",
        url: a.url || "#",
        snippet: a.snippet || "",
        sentiment: (["positive", "negative", "neutral"].includes(a.sentiment)
          ? a.sentiment
          : "neutral") as PerplexityNewsItem["sentiment"],
        publishedAt: a.publishedAt || pulledAt,
      })),
    };
  } catch {
    return {
      pulledAt,
      citations: res.citations,
      provider: res.provider,
      articles: [
        {
          title: `Latest on: ${marketTitle}`,
          source: res.provider === "openrouter" ? "OpenRouter" : "Perplexity",
          url: res.citations[0]?.url ?? "#",
          snippet: res.content.slice(0, 200),
          sentiment: "neutral",
          publishedAt: pulledAt,
        },
      ],
    };
  }
}

export async function fetchMarketSentiment(
  marketTitle: string,
  prompt: string
): Promise<PerplexitySentiment> {
  const res = await queryPerplexity(prompt, {
    model: "sonar",
    systemPrompt: [
      "You are a sentiment analyst for prediction markets.",
      "Return ONLY valid JSON with fields: score (number -1 to 1), label (Bearish/Neutral/Bullish), summary (1 sentence), sources (array of {name, sentiment}).",
      "No markdown, no explanation, just the JSON object.",
    ].join(" "),
    temperature: 0.1,
  });

  try {
    const raw = res.content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const data = JSON.parse(raw) as PerplexitySentiment;
    return {
      score: Math.max(-1, Math.min(1, data.score ?? 0)),
      label: (["Bearish", "Neutral", "Bullish"].includes(data.label)
        ? data.label
        : "Neutral") as PerplexitySentiment["label"],
      summary: data.summary || "",
      sources: Array.isArray(data.sources) ? data.sources : [],
    };
  } catch {
    return {
      score: 0,
      label: "Neutral",
      summary: res.content.slice(0, 150),
      sources: [],
    };
  }
}

export async function fetchMarketResearch(
  prompt: string
): Promise<{ summary: string; citations: PerplexityCitation[]; provider: AiProvider }> {
  const res = await queryPerplexity(prompt, {
    model: "sonar-pro",
    systemPrompt:
      "You are a research analyst for prediction markets. Provide concise, factual analysis with specific data points. 2-3 paragraphs max.",
    temperature: 0.3,
    returnCitations: true,
  });

  return {
    summary: res.content,
    citations: res.citations,
    provider: res.provider,
  };
}
