import type { RecommendationGateResult } from "@/modules/shared/types";

export type GateInput = {
  freshnessMinutes: number;
  maxFreshnessMinutes: number;
  ingestOk: boolean;
  scoringOk: boolean;
};

export function evaluateRecommendationGate(input: GateInput): RecommendationGateResult {
  if (!input.ingestOk) return { allow: false, reason: "INGEST_FAILED" };
  if (!input.scoringOk) return { allow: false, reason: "SCORING_FAILED" };
  if (input.freshnessMinutes > input.maxFreshnessMinutes) {
    return { allow: false, reason: "STALE_DATA" };
  }
  return { allow: true, reason: null };
}
