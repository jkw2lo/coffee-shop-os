import type { Weekday } from "@/db/schema";

const WEEKDAY_BY_SHORT: Record<string, Weekday> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

export type ShopNow = {
  /** Shop-local date, "YYYY-MM-DD". */
  date: string;
  weekday: Weekday;
  /** Minutes since local midnight. */
  minutes: number;
};

/** The current date and time where the shop is, not where the server is. */
export function shopNow(timeZone: string, at: Date = new Date()): ShopNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: WEEKDAY_BY_SHORT[get("weekday")] ?? "mon",
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** "14:30" → 870. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Adds days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

export function weekdayOf(date: string): Weekday {
  const [y, m, d] = date.split("-").map(Number);
  const order: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return order[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** "2026-12-06" → "Sun, Dec 6". */
export function formatShopDate(date: string, opts: { year?: boolean; locale?: string } = {}): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(opts.locale === "zh-CN" ? "zh-CN" : "en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: opts.year ? "numeric" : undefined,
  });
}

export type ChecklistStatus = "done" | "in_progress" | "overdue" | "due" | "upcoming";

/**
 * Where a checklist stands today: finished, started, late (past its window
 * and not finished), due now, or not due yet.
 */
export function checklistStatus(
  window: { windowStart: string | null; windowEnd: string | null },
  run: { completed: boolean } | null,
  minutesNow: number,
): ChecklistStatus {
  if (run?.completed) return "done";
  if (window.windowEnd && minutesNow > toMinutes(window.windowEnd)) return "overdue";
  if (run) return "in_progress";
  if (window.windowStart && minutesNow < toMinutes(window.windowStart)) return "upcoming";
  return "due";
}

/** True when a reading falls outside its allowed range. */
export function isOutOfRange(
  value: number | null,
  min: number | null,
  max: number | null,
): boolean {
  if (value === null) return false;
  return (min !== null && value < min) || (max !== null && value > max);
}
