import { test, expect } from "@playwright/test";

test("edge dashboard loads core pro modules", async ({ page }) => {
  await page.goto("/edge");

  await expect(page.getByRole("heading", { name: "Edge Dashboard (Pro)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Position Context Panel" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best Venue Comparator" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Win Rate by Category" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ROI Curve" })).toBeVisible();
});

test("edge dashboard hides recommendation when gate is closed", async ({ page }) => {
  await page.goto("/edge?gate=closed");

  await expect(page.getByText("Recommendation system temporarily unavailable.")).toBeVisible();
  await expect(page.getByText("Recommendation hidden due to confidence/safety policy.")).toBeVisible();
});
