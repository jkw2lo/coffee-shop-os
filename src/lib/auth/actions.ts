"use server";

import { CURRENCIES, currencyForTimezone, setCurrency } from "@/core/currency";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { setSetting } from "@/lib/setup/progress";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { locations, users } from "@/db/schema";
import { LOCATIONS_TAG } from "@/lib/tags";
import { PASSWORD_ROLES } from "./permissions";
import { hashSecret, verifySecret } from "./secrets";
import { createSession, destroySession } from "./session";
import { DEMO } from "@/lib/demo";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

/** Only same-site paths, so a crafted link can't bounce someone off-site. */
function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

async function checkLock(user: { lockedUntil: Date | null }): Promise<string | null> {
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return `Too many tries. Wait ${mins} minute${mins > 1 ? "s" : ""} and try again.`;
  }
  return null;
}

async function recordFailure(userId: string, attempts: number) {
  const next = attempts + 1;
  await db
    .update(users)
    .set({
      failedAttempts: next >= MAX_ATTEMPTS ? 0 : next,
      lockedUntil: next >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MS) : null,
    })
    .where(eq(users.id, userId));
}

async function recordSuccess(userId: string) {
  await db
    .update(users)
    .set({ failedAttempts: 0, lockedUntil: null, lastSignInAt: new Date() })
    .where(eq(users.id, userId));
}

export async function signInWithPin(
  userId: string,
  pin: string,
  next?: string,
): Promise<ActionResult> {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !user.active || !user.pinHash) return { ok: false, error: "That person can't sign in with a PIN." };
  const locked = await checkLock(user);
  if (locked) return { ok: false, error: locked };
  if (!(await verifySecret(pin, user.pinHash))) {
    await recordFailure(user.id, user.failedAttempts);
    return { ok: false, error: "Wrong PIN." };
  }
  await recordSuccess(user.id);
  // Learn the PIN's length so next time the keypad signs in without pressing Go.
  if (user.pinLength !== pin.length) await db.update(users).set({ pinLength: pin.length }).where(eq(users.id, user.id));
  await createSession(user.id, "pin");
  redirect(safeNext(next));
}

/** Demo only: sign in as any sample person with one tap. */
export async function signInAsDemoPerson(userId: string, next?: string): Promise<ActionResult> {
  if (!DEMO) return { ok: false, error: "That person can't sign in with a PIN." };
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !user.active || !user.pinHash) return { ok: false, error: "That person can't sign in with a PIN." };
  await recordSuccess(user.id);
  await createSession(user.id, "pin");
  redirect(safeNext(next));
}

export async function signInWithPassword(
  email: string,
  password: string,
  next?: string,
): Promise<ActionResult> {
  const user = await db.query.users.findFirst({
    where: eq(sql`lower(${users.email})`, email.trim().toLowerCase()),
  });
  const generic = { ok: false as const, error: "That email and password don't match." };
  if (!user || !user.active || !user.passwordHash || !PASSWORD_ROLES.includes(user.role)) return generic;
  const locked = await checkLock(user);
  if (locked) return { ok: false, error: locked };
  if (!(await verifySecret(password, user.passwordHash))) {
    await recordFailure(user.id, user.failedAttempts);
    return generic;
  }
  await recordSuccess(user.id);
  await createSession(user.id, "password");
  redirect(safeNext(next));
}

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/login");
}

const setupSchema = z.object({
  shopName: z.string().trim().min(1, "Name your shop").max(80),
  timezone: z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz), "Pick a timezone"),
  currency: z.enum(CURRENCIES).optional(),
  name: z.string().trim().min(1, "Add your name").max(60),
  email: z.email("Enter a valid email").max(200),
  password: z.string().min(10, "Use at least 10 characters").max(200),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits"),
});

/** First run only: creates the shop's owner account and signs them in. */
export async function setupOwner(raw: unknown): Promise<ActionResult> {
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (existing.length) return { ok: false, error: "This shop is already set up. Sign in instead." };
  const parsed = setupSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const s = parsed.data;

  const [owner] = await db
    .insert(users)
    .values({
      name: s.name,
      role: "owner",
      email: s.email.toLowerCase(),
      passwordHash: await hashSecret(s.password),
      pinHash: await hashSecret(s.pin),
      pinLength: s.pin.length,
    })
    .returning({ id: users.id });
  const [loc] = await db.select({ id: locations.id }).from(locations).limit(1);
  // The owner's pick; older forms without one get the usual currency for the timezone.
  const currency = s.currency ?? currencyForTimezone(s.timezone);
  if (loc) {
    await db.update(locations).set({ name: s.shopName, timezone: s.timezone, currency }).where(eq(locations.id, loc.id));
  } else {
    await db.insert(locations).values({ name: s.shopName, timezone: s.timezone, currency });
  }
  setCurrency(currency);
  updateTag(LOCATIONS_TAG);
  // They just chose the name and timezone, so that setup step is done.
  await setSetting("setup.shopConfirmed", true);
  await createSession(owner.id, "password");
  redirect("/welcome");
}
