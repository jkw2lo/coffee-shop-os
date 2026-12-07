import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { FEATURES_TAG } from "@/lib/tags";
import { cleanFeatures, FEATURE_IDS, modeOf, toSet, type FeatureId, type FeatureSet, type ModeId } from "./features";

export const FEATURES_KEY = "features";

export type FeatureChoice = {
  enabled: FeatureId[];
  on: FeatureSet;
  mode: ModeId | "custom";
  /** False until the owner picks; until then everything is on. */
  chosen: boolean;
};

/** The shop's feature choice. Shops that never chose keep everything on. */
export async function getFeatures(): Promise<FeatureChoice> {
  "use cache";
  cacheLife("max");
  cacheTag(FEATURES_TAG);
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, FEATURES_KEY) });
  const enabled = row ? cleanFeatures((row.value as { enabled?: unknown })?.enabled) : [...FEATURE_IDS];
  return { enabled, on: toSet(enabled), mode: modeOf(enabled), chosen: !!row };
}
