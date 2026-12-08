import { and, asc, desc, eq, gte, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { timeEntries, users } from "@/db/schema";
import type { Shift } from "@/core/timeclock/hours";

export type ShiftRow = Shift & { userName: string; note: string; editedBy: string; editNote: string };

const toShift = (r: typeof timeEntries.$inferSelect, userName = ""): ShiftRow => ({
  id: r.id,
  userId: r.userId,
  userName,
  clockIn: r.clockIn.getTime(),
  clockOut: r.clockOut?.getTime() ?? null,
  breakMinutes: r.breakMinutes,
  breakStartedAt: r.breakStartedAt?.getTime() ?? null,
  note: r.note,
  editedBy: r.editedBy,
  editNote: r.editNote,
});

export async function getOpenShift(userId: string): Promise<ShiftRow | null> {
  const r = await db.query.timeEntries.findFirst({
    where: and(eq(timeEntries.userId, userId), isNull(timeEntries.clockOut)),
    orderBy: desc(timeEntries.clockIn),
  });
  return r ? toShift(r) : null;
}

export async function getShiftsBetween(from: number, to: number, userId?: string): Promise<ShiftRow[]> {
  const rows = await db
    .select({ e: timeEntries, name: users.name })
    .from(timeEntries)
    .innerJoin(users, eq(users.id, timeEntries.userId))
    .where(
      and(
        gte(timeEntries.clockIn, new Date(from)),
        lt(timeEntries.clockIn, new Date(to)),
        userId ? eq(timeEntries.userId, userId) : undefined,
      ),
    )
    .orderBy(asc(timeEntries.clockIn));
  return rows.map((r) => toShift(r.e, r.name));
}

/** Shifts still open, oldest first: the ones a manager may need to close. */
export async function getOpenShifts(): Promise<ShiftRow[]> {
  const rows = await db
    .select({ e: timeEntries, name: users.name })
    .from(timeEntries)
    .innerJoin(users, eq(users.id, timeEntries.userId))
    .where(isNull(timeEntries.clockOut))
    .orderBy(asc(timeEntries.clockIn));
  return rows.map((r) => toShift(r.e, r.name));
}

export async function getTeam() {
  return db.select({ id: users.id, name: users.name, active: users.active }).from(users).orderBy(asc(users.name));
}
