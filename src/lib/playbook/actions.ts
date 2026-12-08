"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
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
import { getCurrentUser } from "@/lib/session";
import { getShopTimezone } from "@/lib/shop";
import { PLAYBOOK_TAG } from "@/lib/tags";
import { recordRead } from "@/lib/training/receipts";
import { isOutOfRange, shopNow } from "@/core/playbook/time";
import {
  checklistInputSchema,
  resultInputSchema,
  sopInputSchema,
} from "@/core/playbook/validation";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.map(String).join(".");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

const NO_EDIT = { ok: false as const, error: "You don't have permission to edit the playbook." };

// ── Procedures ───────────────────────────────────────────────────────────

export async function saveSop(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return NO_EDIT;
  const parsed = sopInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the procedure.",
      fieldErrors: fieldErrors(parsed.error.issues),
    };
  }
  const input = parsed.data;
  const sopId = input.id ?? crypto.randomUUID();

  const result = await db.transaction(async (tx) => {
    const existing = input.id
      ? await tx.query.sops.findFirst({ where: eq(sops.id, input.id) })
      : undefined;
    if (input.id && !existing) return null;
    const version = existing ? existing.version + 1 : 1;
    const fields = {
      title: input.title,
      category: input.category,
      summary: input.summary,
      status: input.status,
      version,
      updatedAt: new Date(),
    };
    if (existing) {
      await tx.update(sops).set(fields).where(eq(sops.id, sopId));
      await tx.delete(sopSteps).where(eq(sopSteps.sopId, sopId));
    } else {
      await tx.insert(sops).values({ id: sopId, ...fields });
    }
    await tx.insert(sopSteps).values(
      input.steps.map((s, i) => ({
        id: s.id,
        sopId,
        text: s.text,
        note: s.note,
        photo: s.photo ?? null,
        timerSeconds: s.timerSeconds ?? null,
        sortOrder: i,
      })),
    );
    await tx.insert(sopVersions).values({
      sopId,
      version,
      changeNote: input.changeNote || (existing ? "Updated" : "Created"),
      changedBy: user.name,
      notify: input.notify ?? false,
      snapshot: { ...input, id: sopId },
    });
    return { sopId, version };
  });

  if (!result) return { ok: false, error: "This procedure no longer exists." };
  await recordRead(user.id, "sop", result.sopId, result.version);
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: { id: result.sopId } };
}

export async function setSopArchived(id: string, archived: boolean): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return NO_EDIT;
  await db
    .update(sops)
    .set({ status: archived ? "archived" : "active", updatedAt: new Date() })
    .where(eq(sops.id, id));
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: null };
}

// ── Checklist templates ──────────────────────────────────────────────────

export async function saveChecklist(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return NO_EDIT;
  const parsed = checklistInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the checklist.",
      fieldErrors: fieldErrors(parsed.error.issues),
    };
  }
  const { id, items, ...fields } = parsed.data;
  const checklistId = id ?? crypto.randomUUID();

  const sopIds = [...new Set(items.map((i) => i.sopId).filter((x) => x !== null))];
  if (sopIds.length) {
    const found = await db.select({ id: sops.id }).from(sops).where(inArray(sops.id, sopIds));
    if (found.length !== sopIds.length) {
      return { ok: false, error: "A linked procedure no longer exists." };
    }
  }

  const ok = await db.transaction(async (tx) => {
    if (id) {
      const existing = await tx.query.checklists.findFirst({ where: eq(checklists.id, id) });
      if (!existing) return false;
      await tx
        .update(checklists)
        .set({ ...fields, updatedAt: new Date() })
        .where(eq(checklists.id, id));
      await tx.delete(checklistItems).where(eq(checklistItems.checklistId, id));
    } else {
      const count = (await tx.select({ id: checklists.id }).from(checklists)).length;
      await tx.insert(checklists).values({ id: checklistId, ...fields, sortOrder: count });
    }
    await tx.insert(checklistItems).values(
      items.map((item, i) => ({
        ...item,
        unit: item.kind === "temperature" && !item.unit ? "°F" : item.unit,
        checklistId,
        sortOrder: i,
      })),
    );
    return true;
  });

  if (!ok) return { ok: false, error: "This checklist no longer exists." };
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: { id: checklistId } };
}

export async function setChecklistArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return NO_EDIT;
  await db.update(checklists).set({ archived, updatedAt: new Date() }).where(eq(checklists.id, id));
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: null };
}

// ── Running a checklist ──────────────────────────────────────────────────

/** Finds or creates today's run of a checklist, in the shop's timezone. */
export async function startRun(checklistId: string): Promise<ActionResult<{ runId: string }>> {
  const user = await getCurrentUser();
  if (!user.can.runChecklists) return { ok: false, error: "You don't have permission to run checklists." };
  const checklist = await db.query.checklists.findFirst({
    where: eq(checklists.id, checklistId),
  });
  if (!checklist || checklist.archived) {
    return { ok: false, error: "This checklist isn't available." };
  }
  const { date } = shopNow(await getShopTimezone());
  await db.insert(checklistRuns).values({ checklistId, date }).onConflictDoNothing();
  const run = await db.query.checklistRuns.findFirst({
    where: and(eq(checklistRuns.checklistId, checklistId), eq(checklistRuns.date, date)),
  });
  refresh();
  return run ? { ok: true, data: { runId: run.id } } : { ok: false, error: "Couldn't start it." };
}

/** Saves one item's result as soon as it's entered, so progress is shared. */
export async function recordResult(raw: unknown): Promise<ActionResult<{ outOfRange: boolean }>> {
  const user = await getCurrentUser();
  if (!user.can.runChecklists) return { ok: false, error: "You don't have permission to run checklists." };
  const parsed = resultInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Couldn't save that." };
  }
  const input = parsed.data;
  const run = await db.query.checklistRuns.findFirst({ where: eq(checklistRuns.id, input.runId) });
  if (!run) return { ok: false, error: "This checklist run no longer exists." };
  if (run.completedAt) return { ok: false, error: "This checklist is already signed off." };
  const item = await db.query.checklistItems.findFirst({
    where: and(
      eq(checklistItems.id, input.itemId),
      eq(checklistItems.checklistId, run.checklistId),
    ),
  });
  if (!item) return { ok: false, error: "That item was removed from the checklist." };

  const prev = await db.query.checklistResults.findFirst({
    where: and(eq(checklistResults.runId, run.id), eq(checklistResults.itemId, item.id)),
  });
  const value = input.value !== undefined ? input.value : (prev?.value ?? null);
  const text = input.text ?? prev?.text ?? "";
  const note = input.note ?? prev?.note ?? "";
  const done =
    item.kind === "check"
      ? (input.done ?? prev?.done ?? false)
      : item.kind === "text"
        ? text.trim().length > 0
        : value !== null;
  const outOfRange =
    item.kind === "temperature" || item.kind === "number"
      ? isOutOfRange(value, item.min, item.max)
      : false;
  const by = user.name;

  const row = {
    runId: run.id,
    itemId: item.id,
    label: item.label,
    kind: item.kind,
    unit: item.unit,
    min: item.min,
    max: item.max,
    done,
    value,
    text,
    note,
    outOfRange,
    recordedBy: by,
    recordedAt: new Date(),
  };
  await db
    .insert(checklistResults)
    .values(row)
    .onConflictDoUpdate({
      target: [checklistResults.runId, checklistResults.itemId],
      set: row,
    });
  refresh();
  return { ok: true, data: { outOfRange } };
}

/** Signs off a run once every required item is done and flags are explained. */
export async function completeRun(runId: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.runChecklists) return { ok: false, error: "You don't have permission to sign off checklists." };
  const name = user.name;
  const run = await db.query.checklistRuns.findFirst({ where: eq(checklistRuns.id, runId) });
  if (!run) return { ok: false, error: "This checklist run no longer exists." };
  if (run.completedAt) return { ok: true, data: null };

  const [items, results] = await Promise.all([
    db.select().from(checklistItems).where(eq(checklistItems.checklistId, run.checklistId)),
    db.select().from(checklistResults).where(eq(checklistResults.runId, runId)),
  ]);
  const byItem = new Map(results.map((r) => [r.itemId, r]));
  const missing = items.filter((i) => i.required && !byItem.get(i.id)?.done);
  if (missing.length) {
    return {
      ok: false,
      error: `${missing.length} required item${missing.length > 1 ? "s are" : " is"} not done yet.`,
    };
  }
  const unexplained = results.filter((r) => r.outOfRange && !r.note.trim());
  if (unexplained.length) {
    return {
      ok: false,
      error: "Add what you did about each out-of-range reading before signing off.",
    };
  }

  await db
    .update(checklistRuns)
    .set({ completedAt: new Date(), completedBy: name })
    .where(eq(checklistRuns.id, runId));
  refresh();
  return { ok: true, data: null };
}

/** Reopens a signed-off run so a mistake can be corrected. */
export async function reopenRun(runId: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.reopenRuns) {
    return { ok: false, error: "Only a manager can reopen a signed-off checklist." };
  }
  await db
    .update(checklistRuns)
    .set({ completedAt: null, completedBy: "" })
    .where(eq(checklistRuns.id, runId));
  refresh();
  return { ok: true, data: null };
}
