import { formatDays, formatTime } from "@/core/stock/format";
import { fill, type T } from "@/i18n/translate";
import type { ChecklistDef } from "./types";

/** "Every day, 6:00 AM – 7:00 AM", "Mon", "Every day, by 7:00 PM". */
export function describeSchedule(
  c: Pick<ChecklistDef, "days" | "windowStart" | "windowEnd">,
  t: T = (s, v) => fill(s, v),
) {
  const days = formatDays(c.days, t);
  if (c.windowStart && c.windowEnd) {
    return t("{days}, {from} – {to}", { days, from: formatTime(c.windowStart, t), to: formatTime(c.windowEnd, t) });
  }
  if (c.windowEnd) return t("{days}, by {time}", { days, time: formatTime(c.windowEnd, t) });
  if (c.windowStart) return t("{days}, from {time}", { days, time: formatTime(c.windowStart, t) });
  return days;
}

export function formatReading(value: number | null, unit: string) {
  if (value === null) return "—";
  return `${Math.round(value * 10) / 10}${unit === "°F" || unit === "°C" ? "" : " "}${unit}`.trim();
}
