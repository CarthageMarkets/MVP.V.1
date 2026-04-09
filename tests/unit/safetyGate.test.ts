import { describe, expect, it } from "vitest";
import { evaluateRecommendationGate } from "@/modules/scoring/safetyGate";

describe("evaluateRecommendationGate", () => {
  it("blocks when ingest fails", () => {
    const result = evaluateRecommendationGate({
      freshnessMinutes: 10,
      maxFreshnessMinutes: 60,
      ingestOk: false,
      scoringOk: true
    });
    expect(result).toEqual({ allow: false, reason: "INGEST_FAILED" });
  });

  it("blocks when scoring fails", () => {
    const result = evaluateRecommendationGate({
      freshnessMinutes: 10,
      maxFreshnessMinutes: 60,
      ingestOk: true,
      scoringOk: false
    });
    expect(result).toEqual({ allow: false, reason: "SCORING_FAILED" });
  });

  it("blocks when stale", () => {
    const result = evaluateRecommendationGate({
      freshnessMinutes: 61,
      maxFreshnessMinutes: 60,
      ingestOk: true,
      scoringOk: true
    });
    expect(result).toEqual({ allow: false, reason: "STALE_DATA" });
  });

  it("allows when healthy", () => {
    const result = evaluateRecommendationGate({
      freshnessMinutes: 15,
      maxFreshnessMinutes: 60,
      ingestOk: true,
      scoringOk: true
    });
    expect(result).toEqual({ allow: true, reason: null });
  });
});
