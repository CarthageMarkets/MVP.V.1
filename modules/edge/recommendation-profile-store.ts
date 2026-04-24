import type {
  Horizon,
  RecommendationProfile,
  RiskLevel,
} from "@/modules/shared/types";

type RecommendationProfileInput = {
  preferredCategories: string[];
  riskLevel: RiskLevel;
  horizon: Horizon;
};

type SupabaseProfileRow = {
  user_id: string;
  preferred_categories: string[];
  risk_level: RiskLevel;
  horizon: Horizon;
  updated_at: string;
};

const memoryProfiles = new Map<string, RecommendationProfile>();

function normalizeSupabaseUrl(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return {
    url: normalizeSupabaseUrl(url),
    serviceKey,
  };
}

function supabaseHeaders(serviceKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
}

function toProfile(row: SupabaseProfileRow): RecommendationProfile {
  return {
    userId: row.user_id,
    preferredCategories: Array.isArray(row.preferred_categories)
      ? row.preferred_categories.map((item) => String(item))
      : [],
    riskLevel: row.risk_level,
    horizon: row.horizon,
    updatedAt: row.updated_at,
  };
}

function ensureInput(input: RecommendationProfileInput): RecommendationProfileInput {
  const preferredCategories = Array.from(
    new Set((input.preferredCategories ?? []).map((item) => String(item).trim()).filter(Boolean))
  ).slice(0, 2);

  return {
    preferredCategories,
    riskLevel: input.riskLevel,
    horizon: input.horizon,
  };
}

export async function getRecommendationProfile(userId: string): Promise<RecommendationProfile | null> {
  const config = getSupabaseConfig();

  if (!config) {
    return memoryProfiles.get(userId) ?? null;
  }

  const url = `${config.url}/rest/v1/user_recommendation_profiles`;
  const query = new URLSearchParams({
    user_id: `eq.${userId}`,
    select: "user_id,preferred_categories,risk_level,horizon,updated_at",
    limit: "1",
  });

  const response = await fetch(`${url}?${query.toString()}`, {
    headers: supabaseHeaders(config.serviceKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Supabase profile read failed: ${response.status}`);
  }

  const rows = (await response.json()) as SupabaseProfileRow[];
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }

  return toProfile(rows[0]);
}

export async function upsertRecommendationProfile(
  userId: string,
  input: RecommendationProfileInput
): Promise<RecommendationProfile> {
  const normalized = ensureInput(input);
  const config = getSupabaseConfig();

  if (!config) {
    const profile: RecommendationProfile = {
      userId,
      preferredCategories: normalized.preferredCategories,
      riskLevel: normalized.riskLevel,
      horizon: normalized.horizon,
      updatedAt: new Date().toISOString(),
    };
    memoryProfiles.set(userId, profile);
    return profile;
  }

  const upsertUrl = `${config.url}/rest/v1/user_recommendation_profiles?on_conflict=user_id`;

  const response = await fetch(upsertUrl, {
    method: "POST",
    headers: {
      ...supabaseHeaders(config.serviceKey),
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify([
      {
        user_id: userId,
        preferred_categories: normalized.preferredCategories,
        risk_level: normalized.riskLevel,
        horizon: normalized.horizon,
      },
    ]),
  });

  if (!response.ok) {
    throw new Error(`Supabase profile upsert failed: ${response.status}`);
  }

  const rows = (await response.json()) as SupabaseProfileRow[];
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Supabase profile upsert returned no rows");
  }

  return toProfile(rows[0]);
}
