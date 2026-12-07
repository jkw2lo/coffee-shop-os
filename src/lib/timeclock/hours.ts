/** Pure time-clock maths: worked minutes, shop-local days, weekly totals. */

export type Shift = {
  id: string;
  userId: string;
  clockIn: number;
  clockOut: number | null;
  breakMinutes: number;
  breakStartedAt: number | null;
};

/** Open shifts longer than this are flagged as a likely missed clock-out. */
export const LONG_SHIFT_HOURS = 14;

const MINUTE = 60_000;

/** Minutes worked, excluding breaks. Open shifts count up to `now`. */
export function workedMinutes(s: Shift, now: number): number {
  const end = s.clockOut ?? now;
  const onBreak = s.breakStartedAt !== null && s.clockOut === null ? (now - s.breakStartedAt) / MINUTE : 0;
  return Math.max(0, Math.round((end - s.clockIn) / MINUTE - s.breakMinutes - onBreak));
}

export function shiftStatus(s: Shift | null, now: number): "out" | "working" | "break" | "too_long" {
  if (!s || s.clockOut !== null) return "out";
  if (now - s.clockIn > LONG_SHIFT_HOURS * 60 * MINUTE) return "too_long";
  return s.breakStartedAt !== null ? "break" : "working";
}

/** "YYYY-MM-DD" in the shop's timezone. */
export function shopDate(ms: number, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone }).format(ms);
}

/** "7:05" style hours and minutes. */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}

/** Monday of the week containing `date` ("YYYY-MM-DD"). */
export function weekStart(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Minutes per person per day for a week, keyed by the shift's start date. */
export function weekGrid(shifts: Shift[], start: string, timeZone: string, now: number) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const grid = new Map<string, Record<string, number>>();
  for (const s of shifts) {
    const day = shopDate(s.clockIn, timeZone);
    if (!days.includes(day)) continue;
    const row = grid.get(s.userId) ?? Object.fromEntries(days.map((d) => [d, 0]));
    row[day] += workedMinutes(s, now);
    grid.set(s.userId, row);
  }
  return { days, grid };
}

/** Minutes the shop's clock is ahead of UTC at `ms`. */
function zoneOffset(ms: number, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(ms)
      .map((x) => [x.type, x.value]),
  );
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - ms) / 60_000);
}

/** A shop-local date ("YYYY-MM-DD") and time ("HH:MM") as a timestamp. */
export function shopTimeToMs(date: string, time: string, timeZone: string) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  let ms = guess - zoneOffset(guess, timeZone) * 60_000;
  const again = zoneOffset(ms, timeZone);
  if (guess - again * 60_000 !== ms) ms = guess - again * 60_000;
  return ms;
}

/** A timestamp as the shop's local date and "HH:MM". */
export function msToShopTime(ms: number, timeZone: string) {
  const local = new Date(ms + zoneOffset(ms, timeZone) * 60_000).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

/** The current time. Kept here so pages read the clock through one place. */
export const nowMs = () => Date.now();
