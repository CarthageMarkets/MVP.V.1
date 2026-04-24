import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/edge/recommendations/route";
import * as recommendationModule from "@/modules/edge/recommendations";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/edge/recommendations", () => {
  it("returns recommendations for a valid request", async () => {
    vi.spyOn(recommendationModule, "buildRecommendationResponse").mockResolvedValue({
      window: "30d",
      profileSource: "history",
      bestCategory: "Crypto",
      categoryPnl: 68,
      appliedCategory: "Crypto",
      categorySource: "history",
      appliedCategoryPnl: 12.5,
      appliedCategoryHasHistory: true,
      needsOnboarding: false,
      connectionRequired: false,
      message: null,
      recommendations: [
        {
          marketId: "poly-1",
          title: "BTC > 150k",
          category: "Crypto",
          yesPrice: 0.42,
          volume: 100000,
          score: 0.87,
          rationale: ["Aligned with category strength."],
        },
      ],
    });

    const response = await GET(
      new Request("http://localhost/api/edge/recommendations?walletAddress=0x1111111111111111111111111111111111111111&window=30d")
    );

    const payload = (await response.json()) as {
      ok: boolean;
      data?: {
        bestCategory: string;
        recommendations: unknown[];
      };
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.bestCategory).toBe("Crypto");
    expect(payload.data?.recommendations).toHaveLength(1);
  });

  it("returns 400 for invalid window", async () => {
    const response = await GET(
      new Request("http://localhost/api/edge/recommendations?walletAddress=0x1111111111111111111111111111111111111111&window=bad")
    );

    expect(response.status).toBe(400);
  });

  it("returns 400 for invalid category", async () => {
    const response = await GET(
      new Request("http://localhost/api/edge/recommendations?walletAddress=0x1111111111111111111111111111111111111111&window=30d&category=Invalid")
    );

    expect(response.status).toBe(400);
  });

  it("returns 500 when recommendation engine throws", async () => {
    vi.spyOn(recommendationModule, "buildRecommendationResponse").mockRejectedValue(
      new Error("boom")
    );

    const response = await GET(
      new Request("http://localhost/api/edge/recommendations?walletAddress=0x1111111111111111111111111111111111111111&window=30d")
    );

    expect(response.status).toBe(500);
  });
});
