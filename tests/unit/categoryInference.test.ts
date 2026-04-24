import { describe, expect, it } from "vitest";
import { inferCategoryFromText } from "@/modules/edge/markets";

describe("inferCategoryFromText", () => {
  it("does not classify 'Netherlands' text as Crypto due to 'eth' substring", () => {
    const category = inferCategoryFromText("Will Netherlands win the 2026 FIFA World Cup?");
    expect(category).toBe("Sports");
  });

  it("classifies crypto keywords with token boundaries", () => {
    const category = inferCategoryFromText("Will ETH hit $6k by end of Q3?");
    expect(category).toBe("Crypto");
  });
});
