"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
  Horizon,
  RecommendationMarket,
  RecommendationResponse,
  RecommendationWindow,
  RiskLevel,
} from "@/modules/shared/types";
import {
  formatPrice,
  formatVolume,
  getCategories,
  type MarketCategory,
} from "@/modules/edge/markets";

type RecommendationPanelProps = {
  walletAddress: string | null;
};

type ApiSuccess<T> = {
  ok: true;
  data: T;
};

type ApiFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    retryHint: string;
  };
};

type CategorySelection = "auto" | MarketCategory;

const WINDOWS: Array<{ value: RecommendationWindow; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "all", label: "All-time" },
];

function scoreLabel(score: number): string {
  return `${Math.round(score * 100)}% fit`;
}

function windowLabel(window: RecommendationWindow): string {
  if (window === "7d") return "7D";
  if (window === "30d") return "30D";
  return "All-time";
}

function normalizeWalletAddress(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  if (/^0x[a-f0-9]{40}$/.test(trimmed)) return trimmed;
  if (/^[a-f0-9]{40}$/.test(trimmed)) return `0x${trimmed}`;
  return null;
}

function parseCategorySelection(value: string | null, categories: MarketCategory[]): CategorySelection {
  if (!value) return "auto";
  return categories.includes(value as MarketCategory) ? (value as MarketCategory) : "auto";
}

function categorySourceLabel(value: RecommendationResponse["categorySource"]): string {
  if (value === "user") return "Selected";
  if (value === "history") return "From your history";
  if (value === "onboarding") return "From onboarding";
  return "Auto";
}

function formatSignedDollars(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function RecommendationCard({ market }: { market: RecommendationMarket }) {
  return (
    <article className="recommendation-card" data-testid="recommendation-card">
      <div className="recommendation-row">
        <div>
          <h4 className="recommendation-title">{market.title}</h4>
          <p className="recommendation-meta">
            <span className="market-chip">{market.category}</span>
            <span>{formatPrice(market.yesPrice)} YES</span>
            <span>{formatVolume(market.volume)} vol</span>
          </p>
        </div>
        <div className="recommendation-score">{scoreLabel(market.score)}</div>
      </div>
      <p className="recommendation-rationale">{market.rationale.join(" ")}</p>
    </article>
  );
}

export function RecommendationPanel({ walletAddress }: RecommendationPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [windowValue, setWindowValue] = useState<RecommendationWindow>("30d");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<RecommendationResponse | null>(null);
  const [walletInput, setWalletInput] = useState(walletAddress ?? "");

  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>("medium");
  const [horizon, setHorizon] = useState<Horizon>("medium");

  const categories = useMemo(() => getCategories(), []);
  const [categorySelection, setCategorySelection] = useState<CategorySelection>(
    parseCategorySelection(searchParams.get("recCategory"), categories)
  );

  useEffect(() => {
    setWalletInput(walletAddress ?? "");
  }, [walletAddress]);

  useEffect(() => {
    setCategorySelection(parseCategorySelection(searchParams.get("recCategory"), categories));
  }, [searchParams, categories]);

  const loadRecommendations = useCallback(async (
    targetWindow: RecommendationWindow,
    targetCategory: CategorySelection
  ) => {
    if (!walletAddress) {
      setPayload(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        walletAddress,
        window: targetWindow,
      });
      if (targetCategory !== "auto") {
        query.set("category", targetCategory);
      }

      const response = await fetch(`/api/edge/recommendations?${query.toString()}`, {
        method: "GET",
      });
      const body = (await response.json()) as ApiSuccess<RecommendationResponse> | ApiFailure;

      if (!response.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load recommendations." : body.error.message);
      }

      setPayload(body.data);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load recommendations.";
      setError(message);
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    void loadRecommendations(windowValue, categorySelection);
  }, [windowValue, categorySelection, loadRecommendations]);

  const toggleCategory = (category: string) => {
    setPreferredCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((item) => item !== category);
      }

      if (prev.length >= 2) {
        return prev;
      }

      return [...prev, category];
    });
  };

  const submitOnboarding = async () => {
    if (preferredCategories.length === 0) {
      setError("Select at least one category before saving onboarding.");
      return;
    }

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (!walletAddress) {
        throw new Error("Missing wallet address.");
      }

      const query = new URLSearchParams({ walletAddress });
      const response = await fetch(`/api/edge/profile?${query.toString()}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          preferredCategories,
          riskLevel,
          horizon,
        }),
      });

      const body = (await response.json()) as ApiSuccess<{ profile: unknown }> | ApiFailure;

      if (!response.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to save onboarding profile." : body.error.message);
      }

      await loadRecommendations(windowValue, categorySelection);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Unable to save onboarding profile.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const applyWalletAddress = () => {
    const normalized = normalizeWalletAddress(walletInput);
    const isEmpty = walletInput.trim().length === 0;

    if (!normalized && !isEmpty) {
      setError("Wallet must be a valid 0x address.");
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("userId");

    if (normalized) {
      params.set("walletAddress", normalized);
    } else {
      params.delete("walletAddress");
    }

    setError(null);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const applyCategorySelection = (next: CategorySelection) => {
    setCategorySelection(next);

    const params = new URLSearchParams(searchParams.toString());
    if (next === "auto") {
      params.delete("recCategory");
    } else {
      params.set("recCategory", next);
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <section className="recommendation-panel" data-testid="recommendation-panel">
      <div className="recommendation-head">
        <div>
          <h2 className="panel-title">Recommendation Markets</h2>
          <p className="panel-subtitle">Category-driven Polymarket opportunities for your profile</p>
        </div>

        <div className="recommendation-window-tabs" role="group" aria-label="Recommendation window">
          {WINDOWS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`category-pill ${windowValue === option.value ? "active" : ""}`}
              onClick={() => setWindowValue(option.value)}
              data-testid={`window-${option.value}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="recommendation-onboarding-cats" role="group" aria-label="Recommendation category">
        <button
          type="button"
          className={`category-pill ${categorySelection === "auto" ? "active" : ""}`}
          onClick={() => applyCategorySelection("auto")}
          data-testid="category-auto"
        >
          Auto
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={`category-pill ${categorySelection === category ? "active" : ""}`}
            onClick={() => applyCategorySelection(category)}
            data-testid={`category-${category}`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="wallet-switcher">
        <input
          value={walletInput}
          onChange={(event) => setWalletInput(event.target.value)}
          className="wallet-input"
          placeholder="Wallet address (0x...)"
          data-testid="wallet-input"
        />
        <button
          type="button"
          className="category-pill active"
          onClick={applyWalletAddress}
          data-testid="wallet-apply"
        >
          {walletAddress ? "Update Wallet" : "Use Wallet"}
        </button>
        {walletAddress && (
          <button
            type="button"
            className="category-pill"
            onClick={() => {
              setWalletInput("");
              setError(null);
              const params = new URLSearchParams(searchParams.toString());
              params.delete("walletAddress");
              params.delete("userId");
              const query = params.toString();
              router.push(query ? `${pathname}?${query}` : pathname);
            }}
            data-testid="wallet-clear"
          >
            Clear
          </button>
        )}
      </div>
      {walletAddress && (
        <p className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
          Active wallet: {walletAddress}
        </p>
      )}

      {!walletAddress && (
        <p className="badge warn">
          Add `walletAddress=0x...` to the Edge URL to pull real Polymarket account data.
        </p>
      )}

      {walletAddress && loading && <p className="muted">Loading recommendations...</p>}

      {!loading && error && <p className="badge warn">{error}</p>}

      {!loading && payload?.connectionRequired && payload.message && (
        <p className="badge warn">{payload.message}</p>
      )}

      {!loading && payload && !payload.connectionRequired && payload.needsOnboarding ? (
        <div className="recommendation-onboarding">
          <p className="recommendation-onboarding-title">Quick setup for personalized markets</p>
          <p className="muted" style={{ fontSize: 12 }}>
            Choose up to 2 categories, then set your risk level and time horizon.
          </p>

          <div className="recommendation-onboarding-cats" data-testid="onboarding-categories">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`category-pill ${preferredCategories.includes(category) ? "active" : ""}`}
                onClick={() => toggleCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="recommendation-onboarding-grid">
            <label>
              Risk level
              <select
                value={riskLevel}
                onChange={(event) => setRiskLevel(event.target.value as RiskLevel)}
                className="category-pill"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Time horizon
              <select
                value={horizon}
                onChange={(event) => setHorizon(event.target.value as Horizon)}
                className="category-pill"
              >
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            className="category-pill active"
            onClick={submitOnboarding}
            data-testid="onboarding-submit"
          >
            {submitting ? "Saving..." : "Save and get recommendations"}
          </button>
        </div>
      ) : null}

      {!loading && payload && !payload.connectionRequired && !payload.needsOnboarding && (
        <>
          {payload.message && <p className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{payload.message}</p>}
          {payload.appliedCategory && (
            <div className="recommendation-insight" data-testid="recommendation-category-insight">
              Category: {payload.appliedCategory} ({categorySourceLabel(payload.categorySource)})
            </div>
          )}
          {payload.appliedCategory && (
            <div
              className={`recommendation-insight ${
                !payload.appliedCategoryHasHistory
                  ? "neutral"
                  : (payload.appliedCategoryPnl ?? 0) < 0
                    ? "loss"
                    : "profit"
              }`}
              data-testid="recommendation-category-performance"
            >
              {!payload.appliedCategoryHasHistory
                ? `You have never traded ${payload.appliedCategory} yet.`
                : (payload.appliedCategoryPnl ?? 0) < 0
                  ? `You made losses in ${payload.appliedCategory}: ${formatSignedDollars(payload.appliedCategoryPnl ?? 0)} in ${windowLabel(payload.window)}.`
                  : (payload.appliedCategoryPnl ?? 0) > 0
                    ? `Your best trades in ${payload.appliedCategory} are ${formatSignedDollars(payload.appliedCategoryPnl ?? 0)} in ${windowLabel(payload.window)}.`
                    : `You are flat in ${payload.appliedCategory} (${formatSignedDollars(payload.appliedCategoryPnl ?? 0)}) in ${windowLabel(payload.window)}.`}
            </div>
          )}
          <div className="recommendation-insight" data-testid="recommendation-insight">
            {payload.profileSource === "history" && payload.bestCategory && payload.categoryPnl !== null
              ? `You perform best in ${payload.bestCategory} (+$${payload.categoryPnl.toFixed(2)}) in ${windowLabel(payload.window)}.`
              : payload.profileSource === "onboarding" && payload.bestCategory
                ? `Recommendations tuned to your profile (focus: ${payload.bestCategory}) in ${windowLabel(payload.window)}.`
                : `Recommendations in ${windowLabel(payload.window)}.`}
          </div>

          {payload.recommendations.length === 0 ? (
            <p className="badge warn" data-testid="recommendation-empty-category">
              No open markets match this category right now.
            </p>
          ) : (
            <div className="recommendation-list">
              {payload.recommendations.map((market) => (
                <RecommendationCard key={market.marketId} market={market} />
              ))}
            </div>
          )}
          <p className="muted" style={{ fontSize: 11 }}>
            Decision-support only. Review market details, fees, and sizing before placing any trade.
          </p>
        </>
      )}
    </section>
  );
}
