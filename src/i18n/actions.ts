"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Saves the language for the signed-in person (and this device). */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return { ok: false as const };
  const user = await getSessionUser();
  if (user) await db.update(users).set({ locale }).where(eq(users.id, user.id));
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  refresh();
  return { ok: true as const };
}
