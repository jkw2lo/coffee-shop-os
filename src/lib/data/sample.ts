"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashSecret } from "@/lib/auth/secrets";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { createSession, getSessionUser, SESSION_COOKIE } from "@/lib/auth/session";
import { setCurrency } from "@/core/currency";
import { shopToday } from "@/core/data/dates";
import { readShopFile } from "@/core/shop-file";
import { daysSince, shiftShopFile } from "@/core/sample/shift-dates";
import { emptyShop, replaceShop } from "@/lib/data/replace-shop";
import { LOCATIONS_TAG } from "@/lib/tags";
import { isSampleShop, SAMPLE_KEY, SAMPLE_PASSWORD, SAMPLE_TEAM } from "@/lib/data/sample-state";

function validTimeZone(tz: unknown): string | null {
  if (typeof tz !== "string" || !tz) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
}

/**
 * Fills an empty device with a sample shop to look around in: recipes, a few
 * weeks of sales, checklists, stock and a team of five, dated as if it had been
 * running until today. Only on a device with no shop yet. Signs in as the owner.
 */
export async function loadSampleShop(timeZone?: string): Promise<{ ok: false; error: string }> {
  const anyone = await db.select({ id: users.id }).from(users).limit(1);
  if (anyone.length) return { ok: false, error: "This device already has a shop." };

  const { default: raw } = await import("@/core/sample/sample-shop.json");
  const read = readShopFile(raw);
  if (!read.ok) return { ok: false, error: read.error };
  const tz = validTimeZone(timeZone) ?? read.file.shop.timezone;
  const shop = shiftShopFile(read.file, daysSince(read.file.exportedAt, shopToday(tz)));
  for (const location of shop.tables.locations ?? []) Object.assign(location, { timezone: tz, name: "Sample shop" });
  shop.tables.app_settings = [...(shop.tables.app_settings ?? []), { key: SAMPLE_KEY, value: true }];

  const logins = await Promise.all(
    (shop.tables.users ?? []).map(async (u) => {
      const who = SAMPLE_TEAM.find((m) => m.name === u.name);
      const pin = who?.pin ?? "0000";
      return {
        userId: String(u.id),
        pinHash: await hashSecret(pin),
        pinLength: pin.length,
        ...(u.email ? { passwordHash: await hashSecret(SAMPLE_PASSWORD) } : {}),
      };
    }),
  );
  await replaceShop(shop, logins);

  const owner = (shop.tables.users ?? []).find((u) => u.role === "owner");
  setCurrency(shop.shop.currency);
  updateTag(LOCATIONS_TAG);
  if (owner) await createSession(String(owner.id), "pin");
  redirect("/");
}

/** Owner only, and only for the sample shop: wipe it and go to "Set up your shop". */
export async function clearSampleShop(): Promise<{ ok: false; error: string }> {
  const user = await getSessionUser();
  if (!user || !capabilitiesFor(user.role).manageSettings) return { ok: false, error: "Only the owner can do this." };
  if (!(await isSampleShop())) return { ok: false, error: "This isn't the sample shop." };
  await emptyShop();
  (await cookies()).delete(SESSION_COOKIE);
  updateTag(LOCATIONS_TAG);
  redirect("/setup");
}
