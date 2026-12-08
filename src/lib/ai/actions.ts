"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { aiReports } from "@/db/schema";
import { saveRecipe } from "@/lib/recipes/actions";
import { getMainLocation } from "@/lib/shop";
import { getCurrentUser } from "@/lib/session";
import { nowMs } from "@/core/timeclock/hours";
import { runPulseCheck, runTrendScan } from "./claude";
import { EFFORT_LABELS, LASTS_LABELS, readTrendReport } from "./schemas";
import { getLocale, getT } from "@/i18n/server";
import { DEMO, DEMO_OFF } from "@/lib/demo";
import { getAiSettings, readAiSettings, writeAiSettings } from "./settings";
import { shopSnapshot, trendContext } from "./snapshot";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

export async function saveAiSettings(raw: { apiKey?: string; area: string; style: string; nudges: boolean; paused?: boolean }): Promise<Result> {
  if (DEMO) return { ok: false, error: DEMO_OFF };
  const user = await getCurrentUser();
  if (!user.can.manageSettings) return { ok: false, error: "Only the owner can change the AI helper." };
  const current = readAiSettings((await db.query.appSettings.findFirst({ where: (s, { eq }) => eq(s.key, "ai") }))?.value);
  const key = raw.apiKey?.trim() ?? "";
  if (key && !/^sk-ant-[\w-]{20,}$/.test(key)) return { ok: false, error: "That doesn't look like an Anthropic API key. It starts with sk-ant-." };
  await writeAiSettings(readAiSettings({ ...current, ...raw, apiKey: key || current.apiKey }));
  refresh();
  return { ok: true, data: null };
}

export async function removeAiKey(): Promise<Result> {
  if (DEMO) return { ok: false, error: DEMO_OFF };
  const user = await getCurrentUser();
  if (!user.can.manageSettings) return { ok: false, error: "Only the owner can change the AI helper." };
  const current = readAiSettings((await db.query.appSettings.findFirst({ where: (s, { eq }) => eq(s.key, "ai") }))?.value);
  await writeAiSettings({ ...current, apiKey: "" });
  refresh();
  return { ok: true, data: null };
}

export async function scanTrends(): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) return { ok: false, error: "Only owners and managers can look for trends." };
  const ai = await getAiSettings();
  if (ai.pausedNow) return { ok: false, error: "The AI helper is paused. An owner can turn it on in AI settings." };
  if (!ai.apiKey) return { ok: false, error: "Add an API key in Settings → AI helper first." };
  const shop = await getMainLocation();
  const res = await runTrendScan(ai.apiKey, await trendContext(ai.area, ai.style, await getLocale()), shop.timezone);
  if (!res.ok) return res;
  await db.insert(aiReports).values({ kind: "trends", data: { ...res.data, added: {} }, sources: res.sources, model: res.model, createdBy: user.name });
  refresh();
  return { ok: true, data: null };
}

export async function runPulse(): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.can.viewReports || !user.can.manageStock) return { ok: false, error: "Only owners and managers can run a pulse check." };
  const ai = await getAiSettings();
  if (ai.pausedNow) return { ok: false, error: "The AI helper is paused. An owner can turn it on in AI settings." };
  if (!ai.apiKey) return { ok: false, error: "Add an API key in Settings → AI helper first." };
  const res = await runPulseCheck(ai.apiKey, await shopSnapshot(), await getLocale());
  if (!res.ok) return res;
  await db.insert(aiReports).values({ kind: "pulse", data: res.data, model: res.model, createdBy: user.name });
  refresh();
  return { ok: true, data: null };
}

export async function dismissReport(id: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes && !user.can.viewReports) return { ok: false, error: "You can't change this." };
  await db.update(aiReports).set({ dismissedAt: new Date(nowMs()) }).where(and(eq(aiReports.id, id), isNull(aiReports.dismissedAt)));
  refresh();
  return { ok: true, data: null };
}

/** Hides the "get trend ideas" nudge until the next season. */
export async function dismissSeasonNudge(season: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) return { ok: false, error: "You can't change this." };
  const current = readAiSettings((await db.query.appSettings.findFirst({ where: (s, { eq }) => eq(s.key, "ai") }))?.value);
  await writeAiSettings({ ...current, nudgeDismissed: season });
  refresh();
  return { ok: true, data: null };
}

/** Saves a trend idea as a draft recipe to test, without ingredients linked yet. */
export async function addIdeaAsDraft(reportId: string, index: number): Promise<Result<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) return { ok: false, error: "You don't have permission to edit recipes." };
  const row = await db.query.aiReports.findFirst({ where: eq(aiReports.id, reportId) });
  const report = row && readTrendReport(row.data);
  const idea = report?.ideas[index];
  if (!row || !idea) return { ok: false, error: "That idea is gone." };
  const added = { ...((row.data.added as Record<string, string> | undefined) ?? {}) };
  if (added[index]) return { ok: true, data: { id: added[index] } };
  const t = await getT();

  const res = await saveRecipe({
    name: idea.name.slice(0, 120),
    type: idea.type,
    category: t("Seasonal"),
    description: (idea.boardName && idea.boardName !== idea.name ? `${idea.boardName}. ` : "") + idea.why,
    yieldQty: null,
    yieldUnit: null,
    prepMinutes: null,
    notes: [
      t("Trend idea: {lasts} · {effort}", { lasts: t(LASTS_LABELS[idea.lasts]), effort: t(EFFORT_LABELS[idea.effort]) }),
      t("Ingredients: {list}", { list: idea.ingredients.join(", ") }),
      idea.reuses ? t("Uses what you have: {list}", { list: idea.reuses }) : "",
      t("Link ingredients and set prices once you've tested it."),
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 4000),
    status: "draft",
    changeNote: t("Added from a trend idea"),
    variants: [{ id: crypto.randomUUID(), name: "Regular", price: null }],
    components: [],
    steps: idea.howToMake ? [{ id: crypto.randomUUID(), text: idea.howToMake.slice(0, 1000), photo: null }] : [],
  });
  if (!res.ok) return { ok: false, error: res.error };
  added[index] = res.data.id;
  await db.update(aiReports).set({ data: { ...row.data, added } }).where(eq(aiReports.id, reportId));
  refresh();
  return { ok: true, data: { id: res.data.id } };
}

/** Turns the AI helper on or off for the whole shop. */
export async function setAiPaused(paused: boolean): Promise<Result> {
  if (DEMO) return { ok: false, error: DEMO_OFF };
  const user = await getCurrentUser();
  if (!user.can.manageSettings) return { ok: false, error: "Only the owner can change the AI helper." };
  const current = readAiSettings((await db.query.appSettings.findFirst({ where: (s, { eq }) => eq(s.key, "ai") }))?.value);
  await writeAiSettings({ ...current, paused });
  refresh();
  return { ok: true, data: null };
}
