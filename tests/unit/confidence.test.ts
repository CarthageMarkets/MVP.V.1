import { describe, expect, it } from "vitest";
import { classifyConfidence } from "@/modules/mapping/confidence";

describe("classifyConfidence", () => {
  it("returns hidden below 0.80", () => {
    expect(classifyConfidence(0.79)).toBe("hidden");
  });

  it("returns candidate for 0.80-0.89", () => {
    expect(classifyConfidence(0.8)).toBe("candidate");
    expect(classifyConfidence(0.89)).toBe("candidate");
  });

  it("returns eligible at 0.90 and above", () => {
    expect(classifyConfidence(0.9)).toBe("eligible");
  });
});
