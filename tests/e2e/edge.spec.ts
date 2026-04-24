import { test, expect } from "@playwright/test";

test("edge dashboard shows wallet prompt when walletAddress is missing", async ({ page }) => {
  await page.goto("/edge?exchange=polymarket");

  await expect(page.getByRole("heading", { name: "Recommendation Markets" })).toBeVisible();
  await expect(page.getByTestId("category-auto")).toBeVisible();
  await expect(page.getByText(/walletAddress=0x/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best Venue Comparator" })).toBeVisible();
});

test("edge dashboard hides comparator recommendation when gate is closed", async ({ page }) => {
  await page.goto("/edge?exchange=polymarket&gate=closed");

  await expect(page.getByText("Recommendation system temporarily unavailable.")).toBeVisible();
  await expect(page.getByText(/Recommendation hidden/i)).toBeVisible();
});

test("edge keeps walletAddress in exchange switch links", async ({ page }) => {
  const wallet = "0x1111111111111111111111111111111111111111";
  await page.goto(`/edge?exchange=polymarket&walletAddress=${wallet}`);

  await page.getByRole("link", { name: "KALSHI" }).click();
  await expect(page).toHaveURL(new RegExp(`walletAddress=${wallet}`));

  await page.getByRole("link", { name: "POLYMARKET" }).click();
  await expect(page).toHaveURL(new RegExp(`walletAddress=${wallet}`));
});

test("user can change wallet address from panel controls", async ({ page }) => {
  const wallet = "0x2222222222222222222222222222222222222222";
  await page.goto("/edge?exchange=polymarket");

  await page.getByTestId("wallet-input").fill(wallet);
  await page.getByTestId("wallet-apply").click();

  await expect(page).toHaveURL(new RegExp(`walletAddress=${wallet}`));
});

test("window buttons remain interactive without walletAddress", async ({ page }) => {
  await page.goto("/edge?exchange=polymarket");

  await page.getByTestId("window-7d").click();
  await page.getByTestId("window-all").click();

  await expect(page.getByText(/walletAddress=0x/i)).toBeVisible();
});

test("category picker updates recCategory query and supports Auto", async ({ page }) => {
  const wallet = "0x1111111111111111111111111111111111111111";
  await page.goto(`/edge?exchange=polymarket&walletAddress=${wallet}`);

  await page.getByTestId("category-Crypto").click();
  await expect(page).toHaveURL(/recCategory=Crypto/);

  await page.getByTestId("category-auto").click();
  await expect(page).not.toHaveURL(/recCategory=/);
});
