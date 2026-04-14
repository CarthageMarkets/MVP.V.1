import { describe, expect, it } from "vitest";
import {
  normalizeNewsCategoryKey,
  resolveNewsCategoryConfig,
} from "@/modules/ingestion/news-config";

describe("news category config", () => {
  it("maps known categories to expected config", () => {
    const resolved = resolveNewsCategoryConfig("Crypto");

    expect(resolved.categoryKey).toBe("crypto");
    expect(resolved.config.cacheTtlMinutes).toBe(30);
    expect(resolved.config.domains).toContain("coindesk.com");
  });

  it("maps Economics to finance config", () => {
    const resolved = resolveNewsCategoryConfig("Economics");

    expect(resolved.categoryKey).toBe("finance");
    expect(resolved.config.domains).toContain("bloomberg.com");
  });

  it("falls back when category is unknown", () => {
    expect(normalizeNewsCategoryKey("unknown-category")).toBe("fallback");

    const resolved = resolveNewsCategoryConfig("unknown-category");
    expect(resolved.categoryKey).toBe("fallback");
    expect(resolved.config.cacheTtlMinutes).toBe(60);
  });
});
