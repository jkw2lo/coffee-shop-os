import { fill, type T } from "@/i18n/translate";
import { addDays } from "@/core/playbook/time";

/** Whole days from `from` to `to` ("YYYY-MM-DD"); negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const ms = (d: string) => {
    const [y, m, day] = d.split("-").map(Number);
    return Date.UTC(y, m - 1, day);
  };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

export type DueStatus = "overdue" | "due" | "soon" | "ok";

/**
 * When a repeating maintenance task is next due. Never done means due today.
 * "soon" is within a week, so it can be planned around.
 */
export function maintenanceDue(
  lastDoneDate: string | null,
  intervalDays: number,
  today: string,
): { dueDate: string; daysLeft: number; status: DueStatus } {
  const dueDate = lastDoneDate ? addDays(lastDoneDate, intervalDays) : today;
  const daysLeft = daysBetween(today, dueDate);
  const status: DueStatus =
    daysLeft < 0 ? "overdue" : daysLeft === 0 ? "due" : daysLeft <= 7 ? "soon" : "ok";
  return { dueDate, daysLeft, status };
}

export type ExpiryStatus = "expired" | "urgent" | "soon" | "ok" | "none";

/**
 * How close something is to expiring: expired, within 30 days (urgent),
 * within 60 days (soon, time to start renewing), or fine.
 */
export function expiryStatus(
  expiresDate: string | null,
  today: string,
): { status: ExpiryStatus; daysLeft: number | null } {
  if (!expiresDate) return { status: "none", daysLeft: null };
  const daysLeft = daysBetween(today, expiresDate);
  const status: ExpiryStatus =
    daysLeft < 0 ? "expired" : daysLeft <= 30 ? "urgent" : daysLeft <= 60 ? "soon" : "ok";
  return { status, daysLeft };
}

/** "in 5 days", "today", "3 days ago". */
export function describeDays(daysLeft: number, t: T = (s, v) => fill(s, v)): string {
  if (daysLeft === 0) return t("today");
  if (daysLeft === 1) return t("tomorrow");
  if (daysLeft === -1) return t("yesterday");
  return daysLeft > 0 ? t("in {n} days", { n: daysLeft }) : t("{n} days ago", { n: -daysLeft });
}
