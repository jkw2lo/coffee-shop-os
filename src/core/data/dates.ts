/** "YYYY-MM-DD" in the shop's timezone, optionally shifted by whole days. */
export function shopToday(timeZone: string, offsetDays = 0, now = Date.now()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone }).format(now + offsetDays * 24 * 60 * 60 * 1000);
}
