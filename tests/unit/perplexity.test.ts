import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMarketNews } from "@/modules/ingestion/perplexity";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.PERPLEXITY_API_KEY;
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
});
