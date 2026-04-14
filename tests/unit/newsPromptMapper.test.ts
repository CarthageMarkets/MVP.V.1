import { describe, expect, it } from "vitest";
import { buildMarketTopicQuery, marketNewsPrompt } from "@/modules/ingestion/prompts";

describe("market topic query mapper", () => {
  it("maps Iran regime markets to a geopolitical search query", () => {
    const query = buildMarketTopicQuery("Will the Iranian regime fall by April 30?", "Geopolitics");

    expect(query.toLowerCase()).toContain("latest developments in iran");
    expect(query.toLowerCase()).toContain("government stability");
  });

  it("builds news prompt without 48-hour enforcement text", () => {
    const prompt = marketNewsPrompt("Will Curaçao win the 2026 FIFA World Cup?", "Sports");

    expect(prompt).toContain("Search objective:");
    expect(prompt.toLowerCase()).not.toContain("last 48 hours");
    expect(prompt.toLowerCase()).toContain("do not search for or cite prediction market pages");
  });
});
