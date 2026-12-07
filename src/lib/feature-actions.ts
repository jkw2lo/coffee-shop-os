"use server";

import { updateTag } from "next/cache";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { FEATURES_TAG } from "@/lib/tags";
import { cleanFeatures } from "./features";
import { FEATURES_KEY } from "./feature-settings";

export async function saveFeatures(raw: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user.can.manageSettings) return { ok: false, error: "Only the owner can choose which features the shop uses." };
  const value = { enabled: cleanFeatures(raw) };
  await db
    .insert(appSettings)
    .values({ key: FEATURES_KEY, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
  updateTag(FEATURES_TAG);
  return { ok: true };
}
