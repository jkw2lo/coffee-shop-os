import { and, asc, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  checklistItems,
  checklistResults,
  checklistRuns,
  checklists,
  sops,
  sopSteps,
  sopVersions,
} from "@/db/schema";
import { PLAYBOOK_TAG } from "@/lib/tags";
import type {
  ChecklistDef,
  ResultRow,
  RunDetail,
  RunSummary,
  SopDetail,
  SopListEntry,
  SopOption,
} from "@/core/playbook/types";

// ── Procedures (cached) ───────────────────────────────────────────────────

export async function getSopList(): Promise<SopListEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  const [rows, steps] = await Promise.all([
    db.select().from(sops).orderBy(asc(sops.category), asc(sops.title)),
    db.select({ sopId: sopSteps.sopId }).from(sopSteps),
  ]);
  const counts = new Map<string, number>();
  for (const s of steps) counts.set(s.sopId, (counts.get(s.sopId) ?? 0) + 1);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    summary: r.summary,
    status: r.status,
    stepCount: counts.get(r.id) ?? 0,
    updatedAt: r.updatedAt.getTime(),
  }));
}

export async function getSop(id: string): Promise<SopDetail | null> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  const sop = await db.query.sops.findFirst({ where: eq(sops.id, id) });
  if (!sop) return null;
  const [steps, history, usedIn] = await Promise.all([
    db
      .select({ id: sopSteps.id, text: sopSteps.text, note: sopSteps.note, photo: sopSteps.photo, timerSeconds: sopSteps.timerSeconds })
      .from(sopSteps)
      .where(eq(sopSteps.sopId, id))
      .orderBy(asc(sopSteps.sortOrder)),
    db
      .select()
      .from(sopVersions)
      .where(eq(sopVersions.sopId, id))
      .orderBy(desc(sopVersions.version))
      .limit(20),
    db
      .selectDistinct({ id: checklists.id, name: checklists.name })
      .from(checklistItems)
      .innerJoin(checklists, eq(checklists.id, checklistItems.checklistId))
      .where(and(eq(checklistItems.sopId, id), eq(checklists.archived, false))),
  ]);
  return {
    id: sop.id,
    title: sop.title,
    category: sop.category,
    summary: sop.summary,
    status: sop.status,
    version: sop.version,
    updatedAt: sop.updatedAt.getTime(),
    steps,
    usedIn,
    history: history.map((h) => ({
      id: h.id,
      version: h.version,
      changeNote: h.changeNote,
      changedBy: h.changedBy,
      createdAt: h.createdAt.getTime(),
    })),
  };
}

export async function getSopOptions(): Promise<SopOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  const rows = await db
    .select({ id: sops.id, title: sops.title, status: sops.status })
    .from(sops)
    .orderBy(asc(sops.title));
  return rows.filter((r) => r.status !== "archived").map(({ id, title }) => ({ id, title }));
}

export async function getSopCategories(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  const rows = await db.selectDistinct({ c: sops.category }).from(sops).orderBy(asc(sops.category));
  return rows.map((r) => r.c).filter(Boolean);
}

// ── Checklist templates (cached) ──────────────────────────────────────────

async function loadChecklists(where?: ReturnType<typeof eq>): Promise<ChecklistDef[]> {
  const rows = await db
    .select()
    .from(checklists)
    .where(where)
    .orderBy(asc(checklists.sortOrder), asc(checklists.name));
  if (!rows.length) return [];
  const items = await db
    .select({
      id: checklistItems.id,
      checklistId: checklistItems.checklistId,
      label: checklistItems.label,
      kind: checklistItems.kind,
      unit: checklistItems.unit,
      min: checklistItems.min,
      max: checklistItems.max,
      required: checklistItems.required,
      sopId: checklistItems.sopId,
      sopTitle: sops.title,
    })
    .from(checklistItems)
    .leftJoin(sops, eq(sops.id, checklistItems.sopId))
    .where(
      inArray(
        checklistItems.checklistId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(checklistItems.sortOrder));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    days: r.days,
    windowStart: r.windowStart,
    windowEnd: r.windowEnd,
    archived: r.archived,
    items: items
      .filter((i) => i.checklistId === r.id)
      .map((i) => ({
        id: i.id,
        label: i.label,
        kind: i.kind,
        unit: i.unit,
        min: i.min,
        max: i.max,
        required: i.required,
        sopId: i.sopId,
        sopTitle: i.sopTitle,
      })),
  }));
}

export async function getChecklists(): Promise<ChecklistDef[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  return loadChecklists();
}

export async function getChecklist(id: string): Promise<ChecklistDef | null> {
  "use cache";
  cacheLife("max");
  cacheTag(PLAYBOOK_TAG);
  const [c] = await loadChecklists(eq(checklists.id, id));
  return c ?? null;
}

// ── Runs (always fresh: several devices may be filling one in) ────────────

function toResult(r: typeof checklistResults.$inferSelect): ResultRow {
  return {
    itemId: r.itemId,
    label: r.label,
    kind: r.kind,
    unit: r.unit,
    min: r.min,
    max: r.max,
    done: r.done,
    value: r.value,
    text: r.text,
    note: r.note,
    outOfRange: r.outOfRange,
    recordedBy: r.recordedBy,
    recordedAt: r.recordedAt.getTime(),
  };
}

/** Runs on or after a date, newest first, with progress and flagged readings. */
export async function getRunSummaries(opts: {
  fromDate: string;
  checklistId?: string;
}): Promise<RunSummary[]> {
  const runs = await db
    .select({
      id: checklistRuns.id,
      checklistId: checklistRuns.checklistId,
      checklistName: checklists.name,
      date: checklistRuns.date,
      startedAt: checklistRuns.startedAt,
      completedAt: checklistRuns.completedAt,
      completedBy: checklistRuns.completedBy,
    })
    .from(checklistRuns)
    .innerJoin(checklists, eq(checklists.id, checklistRuns.checklistId))
    .where(
      and(
        gte(checklistRuns.date, opts.fromDate),
        opts.checklistId ? eq(checklistRuns.checklistId, opts.checklistId) : undefined,
      ),
    )
    .orderBy(desc(checklistRuns.date), asc(checklists.sortOrder));
  if (!runs.length) return [];

  const [results, itemCounts] = await Promise.all([
    db
      .select()
      .from(checklistResults)
      .where(
        inArray(
          checklistResults.runId,
          runs.map((r) => r.id),
        ),
      ),
    db.select({ checklistId: checklistItems.checklistId }).from(checklistItems),
  ]);
  const totals = new Map<string, number>();
  for (const i of itemCounts) totals.set(i.checklistId, (totals.get(i.checklistId) ?? 0) + 1);

  return runs.map((r) => {
    const mine = results.filter((x) => x.runId === r.id);
    return {
      ...r,
      startedAt: r.startedAt.getTime(),
      completedAt: r.completedAt?.getTime() ?? null,
      doneCount: mine.filter((x) => x.done).length,
      totalCount: Math.max(totals.get(r.checklistId) ?? 0, mine.length),
      outOfRange: mine
        .filter((x) => x.outOfRange)
        .map((x) => ({ label: x.label, value: x.value, unit: x.unit, note: x.note })),
    };
  });
}

export async function getRun(id: string): Promise<RunDetail | null> {
  const run = await db.query.checklistRuns.findFirst({ where: eq(checklistRuns.id, id) });
  if (!run) return null;
  const [[checklist], results, history] = await Promise.all([
    loadChecklists(eq(checklists.id, run.checklistId)),
    db.select().from(checklistResults).where(eq(checklistResults.runId, id)),
    // Earlier runs of the same checklist, newest first, for quick fills.
    db
      .select({ itemId: checklistResults.itemId, value: checklistResults.value, note: checklistResults.note })
      .from(checklistResults)
      .innerJoin(checklistRuns, eq(checklistRuns.id, checklistResults.runId))
      .where(and(eq(checklistRuns.checklistId, run.checklistId), lt(checklistRuns.date, run.date)))
      .orderBy(desc(checklistRuns.date))
      .limit(400),
  ]);
  if (!checklist) return null;
  const lastValues: Record<string, number> = {};
  const pastNotes: Record<string, string[]> = {};
  for (const h of history) {
    if (h.value !== null && !(h.itemId in lastValues)) lastValues[h.itemId] = h.value;
    const note = h.note.trim();
    if (note) {
      const list = (pastNotes[h.itemId] ??= []);
      if (!list.includes(note) && list.length < 3) list.push(note);
    }
  }
  return {
    id: run.id,
    date: run.date,
    startedAt: run.startedAt.getTime(),
    completedAt: run.completedAt?.getTime() ?? null,
    completedBy: run.completedBy,
    checklist,
    results: Object.fromEntries(results.map((r) => [r.itemId, toResult(r)])),
    lastValues,
    pastNotes,
  };
}

export type ReadingRow = {
  runId: string;
  date: string;
  checklistName: string;
  label: string;
  value: number | null;
  unit: string;
  min: number | null;
  max: number | null;
  outOfRange: boolean;
  note: string;
  recordedBy: string;
  recordedAt: number;
};

/** Temperature and number readings on or after a date, newest first. */
export async function getReadings(fromDate: string): Promise<ReadingRow[]> {
  const rows = await db
    .select({
      runId: checklistRuns.id,
      date: checklistRuns.date,
      checklistName: checklists.name,
      label: checklistResults.label,
      value: checklistResults.value,
      unit: checklistResults.unit,
      min: checklistResults.min,
      max: checklistResults.max,
      outOfRange: checklistResults.outOfRange,
      note: checklistResults.note,
      recordedBy: checklistResults.recordedBy,
      recordedAt: checklistResults.recordedAt,
      kind: checklistResults.kind,
    })
    .from(checklistResults)
    .innerJoin(checklistRuns, eq(checklistRuns.id, checklistResults.runId))
    .innerJoin(checklists, eq(checklists.id, checklistRuns.checklistId))
    .where(
      and(
        gte(checklistRuns.date, fromDate),
        inArray(checklistResults.kind, ["temperature", "number"]),
      ),
    )
    .orderBy(desc(checklistRuns.date), desc(checklistResults.recordedAt));
  return rows
    .filter((r) => r.value !== null)
    .map((r) => ({
      runId: r.runId,
      date: r.date,
      checklistName: r.checklistName,
      label: r.label,
      value: r.value,
      unit: r.unit,
      min: r.min,
      max: r.max,
      outOfRange: r.outOfRange,
      note: r.note,
      recordedBy: r.recordedBy,
      recordedAt: r.recordedAt.getTime(),
    }));
}
