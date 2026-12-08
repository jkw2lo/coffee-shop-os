"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  TRAINING_STEP_KINDS,
  trainingAssignments,
  trainingPaths,
  trainingProgress,
  trainingSteps,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { stepState, summarize } from "@/core/training/progress";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const NO_MANAGE = { ok: false as const, error: "Only a manager can change training." };

const pathSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name the path, e.g. New barista").max(120),
  description: z.string().trim().max(1000),
  steps: z
    .array(
      z
        .object({
          id: z.uuid(),
          kind: z.enum(TRAINING_STEP_KINDS),
          refId: z.uuid().nullable(),
          title: z.string().trim().max(200),
          requiresSignoff: z.boolean(),
        })
        .refine((s) => (s.kind === "task" ? s.title.length > 0 : s.refId !== null), {
          message: "Each step needs a procedure, a recipe, or a task description",
        }),
    )
    .min(1, "Add at least one step")
    .max(80),
});

export async function savePath(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.can.manageTraining) return NO_MANAGE;
  const parsed = pathSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the path." };
  const { id, steps, ...fields } = parsed.data;
  const pathId = id ?? crypto.randomUUID();

  await db.transaction(async (tx) => {
    if (id) {
      await tx.update(trainingPaths).set({ ...fields, updatedAt: new Date() }).where(eq(trainingPaths.id, id));
      const keep = steps.map((s) => s.id);
      const old = await tx.select({ id: trainingSteps.id }).from(trainingSteps).where(eq(trainingSteps.pathId, id));
      const removed = old.map((o) => o.id).filter((x) => !keep.includes(x));
      if (removed.length) await tx.delete(trainingSteps).where(inArray(trainingSteps.id, removed));
      for (const [i, s] of steps.entries()) {
        const row = { ...s, pathId, sortOrder: i };
        await tx.insert(trainingSteps).values(row).onConflictDoUpdate({ target: trainingSteps.id, set: row });
      }
    } else {
      await tx.insert(trainingPaths).values({ id: pathId, ...fields });
      await tx.insert(trainingSteps).values(steps.map((s, i) => ({ ...s, pathId, sortOrder: i })));
    }
  });
  // Steps changed, so completions may have too.
  const assignments = await db.select({ id: trainingAssignments.id }).from(trainingAssignments).where(eq(trainingAssignments.pathId, pathId));
  for (const a of assignments) await recomputeCompletion(a.id);
  refresh();
  return { ok: true, data: { id: pathId } };
}

export async function setPathArchived(id: string, archived: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageTraining) return NO_MANAGE;
  await db.update(trainingPaths).set({ archived, updatedAt: new Date() }).where(eq(trainingPaths.id, id));
  refresh();
  return { ok: true, data: null };
}

export async function assignPath(pathId: string, userIds: string[]): Promise<ActionResult<{ added: number }>> {
  const me = await getCurrentUser();
  if (!me.can.manageTraining) return NO_MANAGE;
  const ids = z.array(z.uuid()).max(200).safeParse(userIds);
  if (!ids.success || !ids.data.length) return { ok: false, error: "Pick at least one person." };
  const people = await db.select({ id: users.id }).from(users).where(inArray(users.id, ids.data));
  let added = 0;
  for (const p of people) {
    const res = await db
      .insert(trainingAssignments)
      .values({ pathId, userId: p.id, assignedBy: me.name })
      .onConflictDoNothing()
      .returning({ id: trainingAssignments.id });
    added += res.length;
  }
  refresh();
  return { ok: true, data: { added } };
}

export async function unassign(assignmentId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me.can.manageTraining) return NO_MANAGE;
  await db.delete(trainingAssignments).where(eq(trainingAssignments.id, assignmentId));
  refresh();
  return { ok: true, data: null };
}

async function recomputeCompletion(assignmentId: string) {
  const a = await db.query.trainingAssignments.findFirst({ where: eq(trainingAssignments.id, assignmentId) });
  if (!a) return;
  const [steps, progress] = await Promise.all([
    db.select().from(trainingSteps).where(eq(trainingSteps.pathId, a.pathId)),
    db.select().from(trainingProgress).where(eq(trainingProgress.assignmentId, assignmentId)),
  ]);
  const by = new Map(progress.map((p) => [p.stepId, p]));
  const states = steps.map((s) => {
    const p = by.get(s.id);
    return stepState(s, p && { learnedAt: p.learnedAt?.getTime() ?? null, signedOffAt: p.signedOffAt?.getTime() ?? null });
  });
  const complete = summarize(states).complete;
  if (complete !== !!a.completedAt) {
    await db
      .update(trainingAssignments)
      .set({ completedAt: complete ? new Date() : null })
      .where(eq(trainingAssignments.id, assignmentId));
  }
}

async function loadStep(assignmentId: string, stepId: string) {
  const a = await db.query.trainingAssignments.findFirst({ where: eq(trainingAssignments.id, assignmentId) });
  if (!a) return null;
  const step = await db.query.trainingSteps.findFirst({
    where: and(eq(trainingSteps.id, stepId), eq(trainingSteps.pathId, a.pathId)),
  });
  return step ? { a, step } : null;
}

/** The trainee says they've learned a step (or a manager marks it for them). */
export async function markLearned(assignmentId: string, stepId: string, learned: boolean): Promise<ActionResult> {
  const me = await getCurrentUser();
  const found = await loadStep(assignmentId, stepId);
  if (!found) return { ok: false, error: "That step no longer exists." };
  if (found.a.userId !== me.id && !me.can.manageTraining) {
    return { ok: false, error: "Only the trainee or a manager can mark this." };
  }
  const row = { assignmentId, stepId, learnedAt: learned ? new Date() : null };
  await db
    .insert(trainingProgress)
    .values(row)
    .onConflictDoUpdate({
      target: [trainingProgress.assignmentId, trainingProgress.stepId],
      set: learned ? { learnedAt: row.learnedAt } : { learnedAt: null, signedOffAt: null, signedOffBy: "" },
    });
  await recomputeCompletion(assignmentId);
  refresh();
  return { ok: true, data: null };
}

/** A manager confirms they watched the trainee do it. */
export async function signOffStep(assignmentId: string, stepId: string, signedOff: boolean): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me.can.manageTraining) return { ok: false, error: "Only a manager can sign off training." };
  const found = await loadStep(assignmentId, stepId);
  if (!found) return { ok: false, error: "That step no longer exists." };
  if (found.a.userId === me.id) return { ok: false, error: "Someone else needs to sign off your own training." };
  const now = new Date();
  await db
    .insert(trainingProgress)
    .values({ assignmentId, stepId, learnedAt: now, signedOffAt: signedOff ? now : null, signedOffBy: signedOff ? me.name : "" })
    .onConflictDoUpdate({
      target: [trainingProgress.assignmentId, trainingProgress.stepId],
      set: signedOff ? { signedOffAt: now, signedOffBy: me.name } : { signedOffAt: null, signedOffBy: "" },
    });
  await recomputeCompletion(assignmentId);
  refresh();
  return { ok: true, data: null };
}
