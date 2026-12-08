import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { DEMO } from "@/lib/demo";

export const AI_KEY = "ai";

/** The optional AI helper's settings. The API key never leaves the server. */
export type AiSettings = {
  apiKey: string;
  /** Town or neighbourhood, so trend searches can look locally. */
  area: string;
  /** A line about the shop's style, e.g. "specialty, plant-based friendly". */
  style: string;
  /** Show trend ideas on Today. */
  nudges: boolean;
  /** The season nudge the owner last dismissed, e.g. "2026-winter". */
  nudgeDismissed: string;
  /** Turned off by the owner: shown greyed out, and nothing is sent to Claude. */
  paused: boolean;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function readAiSettings(raw: unknown): AiSettings {
  const v = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    apiKey: str(v.apiKey, 300),
    area: str(v.area, 80),
    style: str(v.style, 160),
    nudges: v.nudges !== false,
    nudgeDismissed: str(v.nudgeDismissed, 20),
    paused: v.paused === true,
  };
}

/** Shows enough of a key to recognise it. */
export function maskKey(key: string) {
  if (!key) return "";
  return `${key.slice(0, 7)}…${key.slice(-4)}`;
}

/** Stored settings, with the server's ANTHROPIC_API_KEY as a fallback key. */
export async function getAiSettings(): Promise<AiSettings & { keySource: "shop" | "server" | null; pausedNow: boolean }> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, AI_KEY) });
  const stored = readAiSettings(row?.value);
  // The same for every shop: on unless the owner turns it off (e.g. where Claude isn't offered).
  const s = { ...stored, pausedNow: stored.paused };
  // The public demo never calls Claude; visitors get the copyable prompts instead.
  if (DEMO) return { ...s, apiKey: "", keySource: null };
  if (s.apiKey) return { ...s, keySource: "shop" };
  const env = process.env.ANTHROPIC_API_KEY?.trim();
  return env ? { ...s, apiKey: env, keySource: "server" } : { ...s, keySource: null };
}

export async function writeAiSettings(next: AiSettings) {
  await db
    .insert(appSettings)
    .values({ key: AI_KEY, value: next })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: next } });
}
