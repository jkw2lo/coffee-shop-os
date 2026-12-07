import { WEEKDAYS, type Weekday } from "@/db/schema";
import type { T } from "@/i18n/translate";

const same: T = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m)) : s);

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

/** "Mon, Wed, Fri" in week order; "Every day" for all seven. */
export function formatDays(days: Weekday[], t: T = same): string {
  if (days.length === 7) return t("Every day");
  return WEEKDAYS.filter((d) => days.includes(d))
    .map((d) => t(WEEKDAY_LABELS[d]))
    .join(t(", "));
}

/** "14:00" → "2:00 PM". */
export function formatTime(hhmm: string | null, t: T = same): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  const time = `${hour}:${String(m).padStart(2, "0")}`;
  return t(h >= 12 ? "{time} PM" : "{time} AM", { time });
}
