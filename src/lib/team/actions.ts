"use server";

import { CURRENCIES, setCurrency } from "@/core/currency";
import { DEMO, DEMO_OFF } from "@/lib/demo";
import { and, eq, ne, sql } from "drizzle-orm";
import { setSetting } from "@/lib/setup/progress";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { locations, ROLES, sessions, users } from "@/db/schema";
import { PASSWORD_ROLES } from "@/lib/auth/permissions";
import { hashSecret } from "@/lib/auth/secrets";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { LOCATIONS_TAG } from "@/lib/tags";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

// ── Shop settings ─────────────────────────────────────────────────────────

const shopSchema = z.object({
  name: z.string().trim().min(1, "Name your shop").max(80),
  timezone: z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz), "Pick a timezone"),
  currency: z.enum(CURRENCIES),
});

export async function saveShopSettings(raw: unknown): Promise<ActionResult> {
  if (DEMO) return { ok: false, error: DEMO_OFF };
  const user = await getCurrentUser();
  if (!user.can.manageSettings) return { ok: false, error: "Only the owner can change shop settings." };
  const parsed = shopSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const loc = await getMainLocation();
  await db.update(locations).set({ ...parsed.data, updatedAt: new Date() }).where(eq(locations.id, loc.id));
  setCurrency(parsed.data.currency);
  await setSetting("setup.shopConfirmed", true);
  updateTag(LOCATIONS_TAG);
  return { ok: true, data: null };
}

// ── Team ──────────────────────────────────────────────────────────────────

const memberSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Add a name").max(60),
  role: z.enum(ROLES),
  email: z.union([z.literal(""), z.email("That email doesn't look right").max(200)]),
  /** Blank keeps the current one. */
  password: z.union([z.literal(""), z.string().min(10, "Passwords need at least 10 characters").max(200)]),
  pin: z.union([z.literal(""), z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits")]),
  active: z.boolean(),
});

async function activeOwnerCount(excludingId?: string) {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.role, "owner"),
        eq(users.active, true),
        excludingId ? ne(users.id, excludingId) : undefined,
      ),
    );
  return rows.length;
}

export async function saveTeamMember(raw: unknown): Promise<ActionResult<{ id: string }>> {
  if (DEMO) return { ok: false, error: DEMO_OFF };
  const me = await getCurrentUser();
  if (!me.can.manageTeam) return { ok: false, error: "Only the owner can manage the team." };
  const parsed = memberSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const m = parsed.data;
  const canPassword = PASSWORD_ROLES.includes(m.role);
  const email = m.email.trim().toLowerCase();

  if (!canPassword && (email || m.password)) {
    return { ok: false, error: "Only owners, managers and bookkeepers sign in with email. Staff and shift leads use a PIN." };
  }
  if (email) {
    const clash = await db.query.users.findFirst({
      where: m.id
        ? and(eq(sql`lower(${users.email})`, email), ne(users.id, m.id))
        : eq(sql`lower(${users.email})`, email),
    });
    if (clash) return { ok: false, error: "Someone else already uses that email." };
  }

  const existing = m.id ? await db.query.users.findFirst({ where: eq(users.id, m.id) }) : undefined;
  if (m.id && !existing) return { ok: false, error: "That person no longer exists." };

  const willHavePin = !!m.pin || !!existing?.pinHash;
  const willHavePassword = canPassword && !!email && (!!m.password || !!existing?.passwordHash);
  if (!willHavePin && !willHavePassword) {
    return {
      ok: false,
      error: canPassword ? "Give them a PIN, or an email and password." : "Give them a PIN so they can sign in.",
    };
  }
  if (canPassword && email && !m.password && !existing?.passwordHash) {
    return { ok: false, error: "Set a password to go with the email." };
  }

  // Never leave the shop without an active owner.
  if (existing?.role === "owner" && existing.active && (m.role !== "owner" || !m.active)) {
    if ((await activeOwnerCount(existing.id)) === 0) {
      return { ok: false, error: "The shop needs at least one active owner. Make someone else an owner first." };
    }
  }

  const fields = {
    name: m.name,
    role: m.role,
    email: canPassword && email ? email : null,
    active: m.active,
    updatedAt: new Date(),
    ...(m.pin ? { pinHash: await hashSecret(m.pin), pinLength: m.pin.length } : {}),
    ...(canPassword && m.password ? { passwordHash: await hashSecret(m.password) } : {}),
    ...(!canPassword ? { passwordHash: null } : {}),
  };

  let id: string;
  if (existing) {
    id = existing.id;
    await db.update(users).set(fields).where(eq(users.id, id));
    // A role change, deactivation or new credentials signs them out everywhere.
    if (existing.role !== m.role || !m.active || m.pin || m.password) {
      if (id !== me.id) await db.delete(sessions).where(eq(sessions.userId, id));
    }
  } else {
    const [row] = await db.insert(users).values(fields).returning({ id: users.id });
    id = row.id;
  }
  refresh();
  return { ok: true, data: { id } };
}
