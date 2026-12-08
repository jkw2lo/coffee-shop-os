"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { db } from "@/db";
import { appSettings, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { APPEARANCE_COOKIE, encodeAppearance, readAppearance } from "@/core/appearance";
import { MASCOT_KEY, readMascot } from "@/core/mascot";

/** Saves this person's colour theme and text size, here and on every device they sign in to. */
export async function saveAppearance(raw: unknown) {
  const user = await getCurrentUser();
  const look = readAppearance(raw);
  await db.update(users).set({ appearance: look }).where(eq(users.id, user.id));
  (await cookies()).set(APPEARANCE_COOKIE, encodeAppearance(look), { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  refresh();
  return { ok: true as const };
}

export async function saveMascot(raw: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user.can.manageBrand && !user.can.manageSettings) {
    return { ok: false, error: "Only owners and managers can change the mascot." };
  }
  const value = readMascot(raw);
  await db
    .insert(appSettings)
    .values({ key: MASCOT_KEY, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
  refresh();
  return { ok: true };
}
