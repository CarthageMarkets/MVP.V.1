import { describe, expect, it } from "vitest";
import {
  getCachedNews,
  invalidateMarketNews,
  setCachedNews,
} from "@/modules/edge/news-cache";

describe("news cache", () => {
  it("returns fresh cache entries before expiry", () => {
    const marketId = "cache-fresh";
    invalidateMarketNews(marketId);

    setCachedNews({
      marketId,
      categoryKey: "finance",
      provider: "perplexity",
      articles: [
        {
          id: "a-1",
          title: "Headline",
          source: "Reuters",
          url: "https://reuters.com",
          publishedAt: new Date().toISOString(),
          sentiment: "neutral",
          snippet: "Snippet",
        },
      ],
      ttlMinutes: 10,
    });

    const cached = getCachedNews(marketId);
    expect(cached).not.toBeNull();
    expect(cached?.articles).toHaveLength(1);
  });

  it("treats expired entries as a cache miss", () => {
    const marketId = "cache-expired";
    invalidateMarketNews(marketId);

    setCachedNews({
      marketId,
      categoryKey: "politics",
      provider: "perplexity",
      articles: [],
      pulledAt: "2020-01-01T00:00:00.000Z",
      ttlMinutes: 1,
    });

    expect(getCachedNews(marketId)).toBeNull();
  });

  it("removes entries when invalidated", () => {
    const marketId = "cache-invalidate";

    setCachedNews({
      marketId,
      categoryKey: "sports",
      provider: "perplexity",
      articles: [],
      ttlMinutes: 10,
    });

    invalidateMarketNews(marketId);
    expect(getCachedNews(marketId)).toBeNull();
  });
});
