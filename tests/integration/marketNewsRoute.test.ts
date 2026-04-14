import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/edge/market-news/route";
import {
  invalidateMarketNews,
  setCachedNews,
} from "@/modules/edge/news-cache";
import * as perplexity from "@/modules/ingestion/perplexity";

const MARKET_ID = "k-001";

beforeEach(() => {
  invalidateMarketNews(MARKET_ID);
  delete process.env.PERPLEXITY_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
});

afterEach(() => {
  invalidateMarketNews(MARKET_ID);
  delete process.env.PERPLEXITY_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  vi.restoreAllMocks();
});

describe("GET /api/edge/market-news", () => {
  it("returns needs_setup when no provider key is configured", async () => {
    const response = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`)
    );
    const payload = (await response.json()) as { ok: boolean; state?: string; articles?: unknown[] };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.state).toBe("needs_setup");
    expect(payload.articles).toEqual([]);
  });

  it("returns fresh on first fetch and then cached within TTL", async () => {
    process.env.PERPLEXITY_API_KEY = "test-key";
    const nowIso = new Date().toISOString();

    const fetchSpy = vi.spyOn(perplexity, "fetchMarketNews").mockResolvedValue({
      pulledAt: nowIso,
      provider: "perplexity",
      citations: [],
      articles: [
        {
          title: "Fed signals pause",
          source: "Reuters",
          url: "https://reuters.com/story",
          snippet: "Policy language softened.",
          sentiment: "neutral",
          publishedAt: "2026-04-14T11:30:00.000Z",
        },
      ],
    });

    const first = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`)
    );
    const firstPayload = (await first.json()) as {
      ok: boolean;
      state?: string;
      pulledAt?: string | null;
      expiresAt?: string | null;
      ttlMinutes?: number | null;
    };

    const second = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`)
    );
    const secondPayload = (await second.json()) as {
      ok: boolean;
      state?: string;
    };

    expect(firstPayload.ok).toBe(true);
    expect(firstPayload.state).toBe("fresh");
    expect(firstPayload.pulledAt).toBeTruthy();
    expect(firstPayload.expiresAt).toBeTruthy();
    expect(firstPayload.ttlMinutes).toBeGreaterThan(0);

    expect(secondPayload.ok).toBe(true);
    expect(secondPayload.state).toBe("cached");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("bypasses cache when force=1", async () => {
    process.env.PERPLEXITY_API_KEY = "test-key";
    const firstPulledAt = new Date().toISOString();
    const secondPulledAt = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const fetchSpy = vi.spyOn(perplexity, "fetchMarketNews");
    fetchSpy.mockResolvedValueOnce({
      pulledAt: firstPulledAt,
      provider: "perplexity",
      citations: [],
      articles: [
        {
          title: "First pull",
          source: "Bloomberg",
          url: "https://bloomberg.com/first",
          snippet: "First version",
          sentiment: "neutral",
          publishedAt: "2026-04-14T11:00:00.000Z",
        },
      ],
    });
    fetchSpy.mockResolvedValueOnce({
      pulledAt: secondPulledAt,
      provider: "perplexity",
      citations: [],
      articles: [
        {
          title: "Second pull",
          source: "Bloomberg",
          url: "https://bloomberg.com/second",
          snippet: "Second version",
          sentiment: "positive",
          publishedAt: "2026-04-14T12:45:00.000Z",
        },
      ],
    });

    await GET(new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`));
    const forced = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=1`)
    );
    const forcedPayload = (await forced.json()) as { ok: boolean; state?: string };

    expect(forcedPayload.ok).toBe(true);
    expect(forcedPayload.state).toBe("fresh");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("returns stale_fallback when upstream fails and stale cache exists", async () => {
    process.env.PERPLEXITY_API_KEY = "test-key";

    setCachedNews({
      marketId: MARKET_ID,
      categoryKey: "finance",
      provider: "perplexity",
      pulledAt: "2020-01-01T00:00:00.000Z",
      ttlMinutes: 1,
      articles: [
        {
          id: "stale-1",
          title: "Old update",
          source: "Reuters",
          url: "https://reuters.com/old",
          publishedAt: "2020-01-01T00:00:00.000Z",
          sentiment: "neutral",
          snippet: "Old snippet",
        },
      ],
    });

    vi.spyOn(perplexity, "fetchMarketNews").mockRejectedValue(new Error("upstream down"));

    const response = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`)
    );
    const payload = (await response.json()) as {
      ok: boolean;
      state?: string;
      articles?: Array<{ id: string }>;
    };

    expect(payload.ok).toBe(true);
    expect(payload.state).toBe("stale_fallback");
    expect(payload.articles?.[0]?.id).toBe("stale-1");
  });

  it("returns a not-found envelope for invalid market id", async () => {
    process.env.PERPLEXITY_API_KEY = "test-key";

    const response = await GET(
      new Request("http://localhost/api/edge/market-news?marketId=does-not-exist&force=0")
    );
    const payload = (await response.json()) as {
      ok: boolean;
      code?: string;
    };

    expect(response.status).toBe(404);
    expect(payload.ok).toBe(false);
    expect(payload.code).toBe("NOT_FOUND");
  });

  it("uses OpenRouter when Perplexity key is not present", async () => {
    process.env.OPENROUTER_API_KEY = "openrouter-key";

    const fetchSpy = vi.spyOn(perplexity, "fetchMarketNews").mockResolvedValue({
      pulledAt: new Date().toISOString(),
      provider: "openrouter",
      citations: [],
      articles: [
        {
          title: "OpenRouter article",
          source: "OpenRouter",
          url: "https://example.com/openrouter",
          snippet: "OpenRouter fallback content",
          sentiment: "neutral",
          publishedAt: new Date().toISOString(),
        },
      ],
    });

    const response = await GET(
      new Request(`http://localhost/api/edge/market-news?marketId=${MARKET_ID}&force=0`)
    );
    const payload = (await response.json()) as {
      ok: boolean;
      state?: string;
      sourcePolicy?: { provider: string };
    };

    expect(payload.ok).toBe(true);
    expect(payload.state).toBe("fresh");
    expect(payload.sourcePolicy?.provider).toBe("openrouter");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
