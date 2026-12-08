import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users, type Role } from "@/db/schema";
import { SESSION_COOKIE } from "./cookie";
import { APPEARANCE_COOKIE, encodeAppearance, readAppearance } from "@/core/appearance";
import { LOCALE_COOKIE } from "@/i18n/config";

export { SESSION_COOKIE };

/** PIN sign-ins last about a shift; password sign-ins last a month. */
const LIFETIME_MS = { pin: 14 * 60 * 60 * 1000, password: 30 * 24 * 60 * 60 * 1000 };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("base64url");
}

/** Starts a session and sets its cookie. Call only from a server action. */
export async function createSession(userId: string, method: "pin" | "password") {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + LIFETIME_MS[method]);
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, method, expiresAt });
  // A shared tablet takes on the look and language of whoever signs in.
  const prefs = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { appearance: true, locale: true } });
  const store = await cookies();
  store.set(APPEARANCE_COOKIE, encodeAppearance(readAppearance(prefs?.appearance)), { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  if (prefs?.locale) store.set(LOCALE_COOKIE, prefs.locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Ends the current session and clears its cookie. Call only from a server action. */
export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  store.delete(SESSION_COOKIE);
}

export type SessionUser = { id: string; name: string; role: Role; email: string | null; locale: string | null };

/** The signed-in user for this request, or null. Deduplicated per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      email: users.email,
      locale: users.locale,
      active: users.active,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    // Expiry is compared in SQL so rendering never reads the clock.
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, sql`(unixepoch() * 1000)`),
      ),
    );
  if (!row || !row.active) return null;
  return { id: row.id, name: row.name, role: row.role, email: row.email, locale: row.locale };
});
