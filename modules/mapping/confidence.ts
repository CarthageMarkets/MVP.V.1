import type { ConfidenceState } from "@/modules/shared/types";

export function classifyConfidence(score: number): ConfidenceState {
  if (score >= 0.9) return "eligible";
  if (score >= 0.8) return "candidate";
  return "hidden";
}
