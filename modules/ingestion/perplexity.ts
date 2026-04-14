const PERPLEXITY_BASE = "https://api.perplexity.ai";

export type PerplexityModel = "sonar" | "sonar-pro" | "sonar-reasoning";

export type PerplexityCitation = {
  url: string;
  title?: string;
};

export type PerplexityResponse = {
  id: string;
  model: string;
  content: string;
  citations: PerplexityCitation[];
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

function getApiKey(): string {
  const key = process.env.PERPLEXITY_API_KEY;
  if (!key) throw new Error("PERPLEXITY_API_KEY is not set");
  return key;
}

export async function queryPerplexity(
  prompt: string,
  options: {
    model?: PerplexityModel;
    systemPrompt?: string;
    temperature?: number;
    returnCitations?: boolean;
    searchDomainFilter?: string[];
  } = {}
): Promise<PerplexityResponse> {
  const model = options.model ?? "sonar";
  const apiKey = getApiKey();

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
    citations: (data.citations ?? []).map((url: string) => ({ url })),
  };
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
};

export async function fetchMarketNews(
  marketTitle: string,
  category: string,
  prompt: string,
  options: FetchMarketNewsOptions = {}
): Promise<FetchMarketNewsResult> {
  const pulledAt = new Date().toISOString();
  const systemPrompt =
    options.systemPromptOverride ??
    [
      "You are a financial news analyst for prediction markets.",
      "Return ONLY valid JSON — an array of objects with fields: title, source, url, snippet, sentiment (positive/negative/neutral), publishedAt (ISO string).",
      "Return 3-5 articles. No markdown, no explanation, just the JSON array.",
      `Category context: ${category}.`,
    ].join(" ");

  const res = await queryPerplexity(prompt, {
    model: "sonar",
    systemPrompt,
    temperature: 0.1,
    returnCitations: true,
    searchDomainFilter: options.domains,
  });

  try {
    // Extract JSON array from response (handle potential markdown wrapping)
    const raw = res.content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const articles = JSON.parse(raw) as PerplexityNewsItem[];
    return {
      pulledAt,
      citations: res.citations,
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
    // Fallback: return a single item from the raw response
    return {
      pulledAt,
      citations: res.citations,
      articles: [
        {
          title: `Latest on: ${marketTitle}`,
          source: "Perplexity",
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
): Promise<{ summary: string; citations: PerplexityCitation[] }> {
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
  };
}
