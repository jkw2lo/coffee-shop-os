"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { FEATURES_TAG } from "@/lib/tags";
import { cleanFeatures, FEATURE_IDS, type FeatureId } from "@/core/features";
import { FEATURES_KEY, readValue, type FeatureSettingValue } from "./feature-settings";

type Result = { ok: true } | { ok: false; error: string };
const NOT_OWNER: Result = { ok: false, error: "Only the owner can choose which features the shop uses." };

async function current(): Promise<FeatureSettingValue> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, FEATURES_KEY) });
  return (
    readValue(row?.value) ?? { enabled: [...FEATURE_IDS], gradual: false, skipped: [], lastUnlockAt: 0, snoozedUntil: null }
  );
}

async function write(value: FeatureSettingValue) {
  await db
    .insert(appSettings)
    .values({ key: FEATURES_KEY, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
  updateTag(FEATURES_TAG);
}

async function isOwner() {
  return (await getCurrentUser()).can.manageSettings;
}

/** Picks exactly these features. Leaves step-by-step mode unless `gradual` is true. */
export async function saveFeatures(raw: unknown, opts: { gradual?: boolean } = {}): Promise<Result> {
  if (!(await isOwner())) return NOT_OWNER;
  const prev = await current();
  const enabled = cleanFeatures(raw);
  await write({
    ...prev,
    enabled,
    gradual: opts.gradual ?? false,
    lastUnlockAt: enabled.length > prev.enabled.length ? Date.now() : prev.lastUnlockAt,
  });
  return { ok: true };
}

/** Step by step: start with just recipes and add features as the shop gets going. */
export async function startGradual(): Promise<Result> {
  if (!(await isOwner())) return NOT_OWNER;
  await write({ enabled: [], gradual: true, skipped: [], lastUnlockAt: Date.now(), snoozedUntil: null });
  return { ok: true };
}

export async function unlockFeature(feature: FeatureId): Promise<Result> {
  if (!(await isOwner())) return NOT_OWNER;
  const prev = await current();
  const enabled = cleanFeatures([...prev.enabled, feature]);
  await write({ ...prev, enabled, lastUnlockAt: Date.now(), snoozedUntil: null });
  return { ok: true };
}

/** "Not yet": ask again in a week. */
export async function snoozeSuggestion(): Promise<Result> {
  if (!(await isOwner())) return NOT_OWNER;
  const prev = await current();
  await write({ ...prev, snoozedUntil: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  return { ok: true };
}

/** "We don't need this": stop suggesting it and move on to the next one. */
export async function skipSuggestion(feature: FeatureId): Promise<Result> {
  if (!(await isOwner())) return NOT_OWNER;
  const prev = await current();
  await write({ ...prev, skipped: cleanFeatures([...prev.skipped, feature]), snoozedUntil: null });
  return { ok: true };
}
