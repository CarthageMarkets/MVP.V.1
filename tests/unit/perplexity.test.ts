import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMarketNews } from "@/modules/ingestion/perplexity";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.PERPLEXITY_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_MODEL;
  vi.restoreAllMocks();
});

describe("fetchMarketNews", () => {
  it("sends domain filters and system prompt override", async () => {
    process.env.PERPLEXITY_API_KEY = "test-key";

    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      return {
        ok: true,
        json: async () => ({
          id: "mock-id",
          model: "sonar",
          choices: [{ message: { content: "[]" } }],
          citations: ["https://reuters.com/sample"],
        }),
      } as unknown as Response;
    });

    global.fetch = fetchMock as unknown as typeof fetch;

    await fetchMarketNews("Fed cuts rates", "Economics", "Prompt text", {
      domains: ["reuters.com", "bloomberg.com"],
      systemPromptOverride: "System override",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [RequestInfo | URL, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      messages: Array<{ role: string; content: string }>;
      search_domain_filter?: string[];
    };

    expect(body.search_domain_filter).toEqual(["reuters.com", "bloomberg.com"]);
    expect(body.messages[0]?.content).toContain("System override");
  });

  it("falls back to OpenRouter when Perplexity key is missing", async () => {
    process.env.OPENROUTER_API_KEY = "or-key";
    process.env.OPENROUTER_MODEL = "openai/gpt-4o-mini";

    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      return {
        ok: true,
        json: async () => ({
          id: "or-id",
          model: "openai/gpt-4o-mini",
          choices: [{ message: { content: "[]" } }],
        }),
      } as unknown as Response;
    });

    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await fetchMarketNews("Fed cuts rates", "Economics", "Prompt text", {
      domains: ["reuters.com"],
      systemPromptOverride: "System override",
    });

    expect(result.provider).toBe("openrouter");

    const [url, init] = fetchMock.mock.calls[0] as [RequestInfo | URL, RequestInit];
    expect(String(url)).toContain("openrouter.ai/api/v1/chat/completions");

    const body = JSON.parse(String(init.body)) as {
      messages: Array<{ role: string; content: string }>;
      search_domain_filter?: string[];
      model?: string;
    };

    expect(body.search_domain_filter).toEqual(["reuters.com"]);
    expect(body.messages[1]?.content).toContain("Prefer sourcing only from these domains");
  });
});
