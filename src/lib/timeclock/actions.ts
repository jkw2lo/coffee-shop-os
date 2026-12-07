"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { timeEntries, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };

async function openShiftFor(userId: string) {
  return db.query.timeEntries.findFirst({
    where: and(eq(timeEntries.userId, userId), isNull(timeEntries.clockOut)),
  });
}

export async function clockIn(): Promise<Result> {
  const user = await getCurrentUser();
  if (await openShiftFor(user.id)) return { ok: false, error: "You're already clocked in." };
  await db.insert(timeEntries).values({ userId: user.id, clockIn: new Date() });
  refresh();
  return { ok: true };
}

export async function startBreak(): Promise<Result> {
  const user = await getCurrentUser();
  const shift = await openShiftFor(user.id);
  if (!shift) return { ok: false, error: "You're not clocked in." };
  if (shift.breakStartedAt) return { ok: true };
  await db.update(timeEntries).set({ breakStartedAt: new Date(), updatedAt: new Date() }).where(eq(timeEntries.id, shift.id));
  refresh();
  return { ok: true };
}

function endBreakPatch(shift: typeof timeEntries.$inferSelect, now: Date) {
  if (!shift.breakStartedAt) return {};
  const minutes = Math.round((now.getTime() - shift.breakStartedAt.getTime()) / 60_000);
  return { breakMinutes: shift.breakMinutes + Math.max(0, minutes), breakStartedAt: null };
}

export async function endBreak(): Promise<Result> {
  const user = await getCurrentUser();
  const shift = await openShiftFor(user.id);
  if (!shift) return { ok: false, error: "You're not clocked in." };
  const now = new Date();
  await db.update(timeEntries).set({ ...endBreakPatch(shift, now), updatedAt: now }).where(eq(timeEntries.id, shift.id));
  refresh();
  return { ok: true };
}

export async function clockOut(note = ""): Promise<Result> {
  const user = await getCurrentUser();
  const shift = await openShiftFor(user.id);
  if (!shift) return { ok: false, error: "You're not clocked in." };
  const now = new Date();
  await db
    .update(timeEntries)
    .set({ ...endBreakPatch(shift, now), clockOut: now, note: String(note).slice(0, 300), updatedAt: now })
    .where(eq(timeEntries.id, shift.id));
  refresh();
  return { ok: true };
}

const entrySchema = z
  .object({
    id: z.uuid().optional(),
    userId: z.uuid(),
    clockIn: z.number().int().positive(),
    clockOut: z.number().int().positive().nullable(),
    breakMinutes: z.number().int().min(0).max(24 * 60),
    editNote: z.string().trim().min(1, "Say why the time was changed").max(300),
  })
  .refine((e) => e.clockOut === null || e.clockOut > e.clockIn, { message: "Clock-out must be after clock-in" })
  .refine((e) => e.clockOut === null || (e.clockOut - e.clockIn) / 3_600_000 <= 24, { message: "A shift can't be longer than 24 hours" });

/** Managers fix a missed punch or add a shift. Every edit keeps who and why. */
export async function saveShift(raw: unknown): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.can.manageTime) return { ok: false, error: "Only managers can change time records." };
  const parsed = entrySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the times." };
  const e = parsed.data;
  const person = await db.query.users.findFirst({ where: eq(users.id, e.userId) });
  if (!person) return { ok: false, error: "That person no longer exists." };
  const values = {
    userId: e.userId,
    clockIn: new Date(e.clockIn),
    clockOut: e.clockOut === null ? null : new Date(e.clockOut),
    breakMinutes: e.breakMinutes,
    breakStartedAt: null,
    editedBy: user.name,
    editNote: e.editNote,
    updatedAt: new Date(),
  };
  if (e.id) {
    const existing = await db.query.timeEntries.findFirst({ where: eq(timeEntries.id, e.id) });
    if (!existing) return { ok: false, error: "That shift no longer exists." };
    await db.update(timeEntries).set(values).where(eq(timeEntries.id, e.id));
  } else {
    await db.insert(timeEntries).values(values);
  }
  refresh();
  return { ok: true };
}

export async function deleteShift(id: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.can.manageTime) return { ok: false, error: "Only managers can change time records." };
  await db.delete(timeEntries).where(eq(timeEntries.id, id));
  refresh();
  return { ok: true };
}
