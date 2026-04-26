import { expect, test } from "@playwright/test";

const wallet = "0x1111111111111111111111111111111111111111";

const dashboardPayload = {
  ok: true,
  data: {
    source: "polymarket",
    requestedWallet: wallet,
    resolvedWallet: "0x2222222222222222222222222222222222222222",
    usedProxyWallet: true,
    profile: {
      proxyWallet: "0x2222222222222222222222222222222222222222",
      name: null,
      pseudonym: "Desk Alpha",
    },
    summary: {
      openPositions: 2,
      notionalValue: 1400,
      cashPnl: 120,
      realizedPnl: -20,
      totalPnl: 100,
      recentTradeCount: 4,
      lastUpdated: "2026-04-24T12:00:00.000Z",
    },
    positions: [
      {
        conditionId: "cond-1",
        title: "Bitcoin above 120k in Q2?",
        outcome: "Yes",
        category: "Crypto",
        size: 20,
        currentPrice: 0.6,
        notionalValue: 12,
        cashPnl: 90,
        realizedPnl: 10,
        totalPnl: 100,
        updatedAt: "2026-04-24T12:00:00.000Z",
      },
      {
        conditionId: "cond-2",
        title: "US recession in 2026?",
        outcome: "No",
        category: "Economics",
        size: 10,
        currentPrice: 0.2,
        notionalValue: 2,
        cashPnl: -10,
        realizedPnl: -10,
        totalPnl: -20,
        updatedAt: "2026-04-23T12:00:00.000Z",
      },
    ],
    recentTrades: [
      {
        id: "trade-1",
        conditionId: "cond-1",
        title: "Bitcoin above 120k in Q2?",
        category: "Crypto",
        side: "BUY",
        outcome: "Yes",
        size: 10,
        price: 0.55,
        notionalValue: 5.5,
        timestamp: "2026-04-24T12:00:00.000Z",
      },
      {
        id: "trade-2",
        conditionId: "cond-2",
        title: "US recession in 2026?",
        category: "Economics",
        side: "SELL",
        outcome: "No",
        size: 5,
        price: 0.35,
        notionalValue: 1.75,
        timestamp: "2026-04-23T12:00:00.000Z",
      },
    ],
    categoryBreakdown: [
      {
        category: "Crypto",
        positionCount: 1,
        tradeCount: 1,
        notionalValue: 12,
        totalPnl: 100,
      },
      {
        category: "Economics",
        positionCount: 1,
        tradeCount: 1,
        notionalValue: 2,
        totalPnl: -20,
      },
    ],
    analytics30d: {
      windowStart: "2026-03-25T12:00:00.000Z",
      windowEnd: "2026-04-24T12:00:00.000Z",
      tradeCount: 2,
      buyCount: 1,
      sellCount: 1,
      volume: 7.25,
      bestCategory: "Crypto",
      worstCategory: "Economics",
      bestPosition: {
        conditionId: "cond-1",
        title: "Bitcoin above 120k in Q2?",
        outcome: "Yes",
        category: "Crypto",
        size: 20,
        currentPrice: 0.6,
        notionalValue: 12,
        cashPnl: 90,
        realizedPnl: 10,
        totalPnl: 100,
        updatedAt: "2026-04-24T12:00:00.000Z",
      },
      worstPosition: {
        conditionId: "cond-2",
        title: "US recession in 2026?",
        outcome: "No",
        category: "Economics",
        size: 10,
        currentPrice: 0.2,
        notionalValue: 2,
        cashPnl: -10,
        realizedPnl: -10,
        totalPnl: -20,
        updatedAt: "2026-04-23T12:00:00.000Z",
      },
      activity: [
        { date: "2026-04-23", tradeCount: 1, buyCount: 0, sellCount: 1, volume: 1.75 },
        { date: "2026-04-24", tradeCount: 1, buyCount: 1, sellCount: 0, volume: 5.5 },
      ],
      themes: ["Crypto is your strongest marked category."],
    },
    categoryPerformance: [
      {
        category: "Crypto",
        tradeCount: 1,
        buyCount: 1,
        sellCount: 0,
        volume: 5.5,
        notionalValue: 12,
        totalPnl: 100,
      },
      {
        category: "Economics",
        tradeCount: 1,
        buyCount: 0,
        sellCount: 1,
        volume: 1.75,
        notionalValue: 2,
        totalPnl: -20,
      },
    ],
    recommendedMarkets: [
      {
        marketId: "poly-btc",
        title: "Bitcoin above $150k by end of 2026?",
        category: "Crypto",
        yesPrice: 0.31,
        marketImpliedChance: 0.31,
        volume: 500000,
        expiresAt: "2026-12-31T00:00:00.000Z",
        personalFit: 0.91,
        rationale: ["Crypto is one of your strongest marked categories."],
        externalUrl: "https://polymarket.com",
      },
    ],
    wrapped: {
      topCategory: "Crypto",
      biggestWinTitle: "Bitcoin above 120k in Q2?",
      biggestDragTitle: "US recession in 2026?",
      tradingPersonality: "Crypto specialist",
      nextMarketsToWatch: ["Bitcoin above $150k by end of 2026?"],
    },
    snapshotId: "snapshot-1",
  },
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/dashboard/polymarket/wallet*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(dashboardPayload),
    });
  });

  await page.route("**/api/dashboard/pnl-chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        data: {
          answer: "Crypto is currently your most profitable category, and the latest profitable position update is Bitcoin above 120k in Q2.",
          citations: [],
          source: "fallback",
        },
      }),
    });
  });
});

test("dashboard shows empty state when walletAddress is missing", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page.getByTestId("dashboard-empty-state")).toBeVisible();
  await expect(page.getByText(/walletAddress=0x/i)).toBeVisible();
});

test("entering a wallet updates the url and loads the command center", async ({ page }) => {
  await page.goto("/dashboard");

  await page.getByTestId("dashboard-wallet-input").fill(wallet);
  await page.getByTestId("dashboard-wallet-apply").click();

  await expect(page).toHaveURL(new RegExp(`walletAddress=${wallet}`));
  await expect(page.getByRole("heading", { name: "Active positions" })).toBeVisible();
  await expect(page.getByTestId("positions-table")).toBeVisible();
  await expect(page.getByTestId("recent-trade-row")).toHaveCount(2);
});

test("dashboard navigation preserves the wallet query", async ({ page }) => {
  await page.goto(`/dashboard?walletAddress=${wallet}`);

  await expect(page.getByText("Desk Alpha")).toBeVisible();
  await page.getByRole("link", { name: "Edge", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`walletAddress=${wallet}`));
});

test("dashboard remains readable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/dashboard?walletAddress=${wallet}`);

  await expect(page.getByRole("heading", { name: "Polymarket portfolio dashboard" })).toBeVisible();
  await expect(page.getByTestId("positions-table")).toBeVisible();
});

test("inline pnl chat answers from the cached wallet snapshot", async ({ page }) => {
  await page.goto(`/dashboard?walletAddress=${wallet}`);

  await expect(page.getByTestId("wallet-analyst")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Talk to your wallet P&L" })).toBeVisible();

  await page.getByTestId("pnl-chat-input").fill("Which category made me the most profit?");
  await page.getByTestId("pnl-chat-submit").click();
  await expect(page.getByText(/most profitable category/i)).toBeVisible();

  const href = await page.getByTestId("pnl-chat-popout").getAttribute("href");
  expect(href).toContain(`/dashboard/chat?walletAddress=${wallet}`);
});

test("dashboard shows recommendation charts and wrapped recap", async ({ page }) => {
  await page.goto(`/dashboard?walletAddress=${wallet}`);

  await expect(page.getByTestId("category-bubbles")).toBeVisible();
  await expect(page.getByTestId("activity-chart")).toBeVisible();
  await expect(page.getByTestId("dashboard-recommendations")).toContainText("Bitcoin above $150k");
  await expect(page.getByTestId("wallet-wrapped")).toContainText("Crypto specialist");
});
