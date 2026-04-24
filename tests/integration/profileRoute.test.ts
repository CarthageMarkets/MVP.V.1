import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/edge/profile/route";
import * as profileStore from "@/modules/edge/recommendation-profile-store";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("/api/edge/profile", () => {
  it("returns saved profile on GET", async () => {
    vi.spyOn(profileStore, "getRecommendationProfile").mockResolvedValue({
      userId: "0x1111111111111111111111111111111111111111",
      preferredCategories: ["Crypto"],
      riskLevel: "medium",
      horizon: "medium",
      updatedAt: new Date().toISOString(),
    });

    const response = await GET(
      new Request("http://localhost/api/edge/profile?walletAddress=0x1111111111111111111111111111111111111111")
    );
    const payload = (await response.json()) as { ok: boolean; data?: { profile: { userId: string } } };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data?.profile.userId).toBe("0x1111111111111111111111111111111111111111");
  });

  it("validates POST payload", async () => {
    const response = await POST(
      new Request("http://localhost/api/edge/profile?walletAddress=0x1111111111111111111111111111111111111111", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredCategories: [], riskLevel: "bad", horizon: "bad" }),
      })
    );

    expect(response.status).toBe(400);
  });

  it("upserts profile on valid POST", async () => {
    vi.spyOn(profileStore, "upsertRecommendationProfile").mockResolvedValue({
      userId: "0x1111111111111111111111111111111111111111",
      preferredCategories: ["Crypto", "Economics"],
      riskLevel: "high",
      horizon: "short",
      updatedAt: new Date().toISOString(),
    });

    const response = await POST(
      new Request("http://localhost/api/edge/profile?walletAddress=0x1111111111111111111111111111111111111111", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredCategories: ["Crypto", "Economics"],
          riskLevel: "high",
          horizon: "short",
        }),
      })
    );

    const payload = (await response.json()) as { ok: boolean; data?: { profile: { userId: string } } };

    expect(response.status).toBe(201);
    expect(payload.ok).toBe(true);
    expect(payload.data?.profile.userId).toBe("0x1111111111111111111111111111111111111111");
  });
});
