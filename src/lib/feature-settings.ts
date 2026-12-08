import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { FEATURES_TAG } from "@/lib/tags";
import { cleanFeatures, FEATURE_IDS, modeOf, toSet, type FeatureId, type FeatureSet, type ModeId } from "@/core/features";

export const FEATURES_KEY = "features";

/** What's stored under the "features" setting. */
export type FeatureSettingValue = {
  enabled: FeatureId[];
  /** Step-by-step mode: suggest the next feature as the shop gets going. */
  gradual: boolean;
  /** Features the owner said they don't need, so they're not suggested. */
  skipped: FeatureId[];
  lastUnlockAt: number;
  snoozedUntil: number | null;
};

export type FeatureChoice = FeatureSettingValue & {
  on: FeatureSet;
  mode: ModeId | "custom" | "gradual";
  /** False until the owner picks; until then everything is on. */
  chosen: boolean;
};

export function readValue(raw: unknown): FeatureSettingValue | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Record<string, unknown>;
  return {
    enabled: cleanFeatures(v.enabled),
    gradual: v.gradual === true,
    skipped: cleanFeatures(v.skipped),
    lastUnlockAt: typeof v.lastUnlockAt === "number" ? v.lastUnlockAt : 0,
    snoozedUntil: typeof v.snoozedUntil === "number" ? v.snoozedUntil : null,
  };
}

/** The shop's feature choice. Shops that never chose keep everything on. */
export async function getFeatures(): Promise<FeatureChoice> {
  "use cache";
  cacheLife("max");
  cacheTag(FEATURES_TAG);
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, FEATURES_KEY) });
  const value = readValue(row?.value) ?? {
    enabled: [...FEATURE_IDS],
    gradual: false,
    skipped: [],
    lastUnlockAt: 0,
    snoozedUntil: null,
  };
  return {
    ...value,
    on: toSet(value.enabled),
    mode: value.gradual ? "gradual" : modeOf(value.enabled),
    chosen: !!row,
  };
}
