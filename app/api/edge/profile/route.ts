import { parseEdgeWalletQuery } from "@/modules/edge/contracts";
import {
  getRecommendationProfile,
  upsertRecommendationProfile,
} from "@/modules/edge/recommendation-profile-store";
import { apiError, apiOk } from "@/modules/shared/http";
import type { Horizon, RiskLevel } from "@/modules/shared/types";

type ProfilePayload = {
  preferredCategories: string[];
  riskLevel: RiskLevel;
  horizon: Horizon;
};

function isRiskLevel(value: unknown): value is RiskLevel {
  return value === "low" || value === "medium" || value === "high";
}

function isHorizon(value: unknown): value is Horizon {
  return value === "short" || value === "medium" || value === "long";
}

function parsePayload(input: unknown): ProfilePayload | null {
  if (!input || typeof input !== "object") return null;

  const data = input as Partial<ProfilePayload>;
  const preferredCategories = Array.isArray(data.preferredCategories)
    ? Array.from(
        new Set(data.preferredCategories.map((item) => String(item).trim()).filter(Boolean))
      ).slice(0, 2)
    : [];

  if (!isRiskLevel(data.riskLevel) || !isHorizon(data.horizon) || preferredCategories.length === 0) {
    return null;
  }

  return {
    preferredCategories,
    riskLevel: data.riskLevel,
    horizon: data.horizon,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const walletQuery = parseEdgeWalletQuery(url);

  if (!walletQuery) {
    return apiError(
      "INVALID_QUERY",
      "walletAddress is required in 0x... format.",
      "Pass a valid walletAddress query parameter and retry.",
      400
    );
  }

  try {
    const profile = await getRecommendationProfile(walletQuery.walletAddress);
    return apiOk({ profile });
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to read recommendation profile.",
      "Retry shortly; if this persists, inspect profile storage connectivity.",
      500
    );
  }
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const walletQuery = parseEdgeWalletQuery(url);

  if (!walletQuery) {
    return apiError(
      "INVALID_QUERY",
      "walletAddress is required in 0x... format.",
      "Pass a valid walletAddress query parameter and retry.",
      400
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(
      "INVALID_QUERY",
      "Request body must be valid JSON.",
      "Send a JSON payload with onboarding profile fields.",
      400
    );
  }

  const payload = parsePayload(body);

  if (!payload) {
    return apiError(
      "INVALID_QUERY",
      "Payload must include preferredCategories (1-2), riskLevel, and horizon.",
      "Check payload fields and retry.",
      400
    );
  }

  try {
    const profile = await upsertRecommendationProfile(walletQuery.walletAddress, payload);
    return apiOk({ profile }, 201);
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Unable to save recommendation profile.",
      "Retry shortly; if this persists, inspect profile storage connectivity.",
      500
    );
  }
}
