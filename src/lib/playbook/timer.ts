/** Timers for procedure steps that involve waiting. */

const UNITS: [RegExp, number][] = [
  [/^(h|hr|hrs|hour|hours)$/, 3600],
  [/^(m|min|mins|minute|minutes)$/, 60],
  [/^(s|sec|secs|second|seconds)$/, 1],
  [/^(小时)$/, 3600],
  [/^(分钟|分)$/, 60],
  [/^(秒钟|秒)$/, 1],
];

/**
 * Finds a wait in a step's text, e.g. "Steep 15 minutes" → 900, "Let it sit
 * 2–3 min" → 180 (the longer end), "rinse for 30 seconds" → 30. Returns null
 * when there's no duration or it's under 5 seconds.
 */
export function suggestTimer(text: string): number | null {
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to|~)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s|小时|分钟|分|秒钟|秒)(?![a-z])/gi;
  let best: number | null = null;
  for (const m of text.matchAll(re)) {
    const amount = Number(m[2] ?? m[1]);
    const unit = UNITS.find(([u]) => u.test(m[3].toLowerCase()))?.[1];
    if (!unit || !Number.isFinite(amount)) continue;
    const seconds = Math.round(amount * unit);
    if (seconds >= 5 && seconds <= 4 * 3600 && (best === null || seconds > best)) best = seconds;
  }
  return best;
}

/** 90 → "1:30", 3725 → "1:02:05". */
export function formatTimer(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** "1:30" or "90" or "2m" → seconds; null if it can't be read. */
export function parseTimerInput(value: string): number | null {
  const v = value.trim().toLowerCase();
  if (!v) return null;
  const clock = v.match(/^(?:(\d+):)?(\d+):(\d{1,2})$/);
  if (clock) return Number(clock[1] ?? 0) * 3600 + Number(clock[2]) * 60 + Number(clock[3]);
  const plain = v.match(/^(\d+(?:\.\d+)?)\s*(h|m|min|s|sec)?$/);
  if (!plain) return null;
  const n = Number(plain[1]);
  const unit = plain[2]?.startsWith("h") ? 3600 : plain[2]?.startsWith("s") ? 1 : 60;
  return Math.round(n * unit);
}
