import { formatDays, formatTime } from "@/lib/stock/format";
import type { ChecklistDef } from "./types";

/** "Every day, 6:00 AM – 7:00 AM", "Mon", "Every day, by 7:00 PM". */
export function describeSchedule(c: Pick<ChecklistDef, "days" | "windowStart" | "windowEnd">) {
  const days = formatDays(c.days);
  if (c.windowStart && c.windowEnd) {
    return `${days}, ${formatTime(c.windowStart)} – ${formatTime(c.windowEnd)}`;
  }
  if (c.windowEnd) return `${days}, by ${formatTime(c.windowEnd)}`;
  if (c.windowStart) return `${days}, from ${formatTime(c.windowStart)}`;
  return days;
}

export function formatReading(value: number | null, unit: string) {
  if (value === null) return "—";
  return `${Math.round(value * 10) / 10}${unit === "°F" || unit === "°C" ? "" : " "}${unit}`.trim();
}
