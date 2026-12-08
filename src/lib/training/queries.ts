import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  recipes,
  sops,
  trainingAssignments,
  trainingPaths,
  trainingProgress,
  trainingSteps,
  users,
  type Role,
  type TrainingStepKind,
} from "@/db/schema";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { stepState, summarize, type StepState } from "@/core/training/progress";

export type StepRow = {
  id: string;
  kind: TrainingStepKind;
  refId: string | null;
  title: string;
  /** Link to the procedure or recipe, if any. */
  href: string | null;
  requiresSignoff: boolean;
};

export type PathRow = {
  id: string;
  name: string;
  description: string;
  archived: boolean;
  steps: StepRow[];
  assigned: number;
  completed: number;
};

export type AssignmentRow = {
  id: string;
  pathId: string;
  pathName: string;
  userId: string;
  userName: string;
  assignedBy: string;
  assignedAt: number;
  completedAt: number | null;
  steps: (StepRow & {
    state: StepState;
    learnedAt: number | null;
    signedOffAt: number | null;
    signedOffBy: string;
  })[];
  done: number;
  total: number;
  awaiting: number;
};

async function loadPaths(ids?: string[]): Promise<PathRow[]> {
  const paths = await db
    .select()
    .from(trainingPaths)
    .where(ids ? inArray(trainingPaths.id, ids) : undefined)
    .orderBy(asc(trainingPaths.name));
  if (!paths.length) return [];
  const [steps, sopRows, recipeRows, assignments] = await Promise.all([
    db
      .select()
      .from(trainingSteps)
      .where(inArray(trainingSteps.pathId, paths.map((p) => p.id)))
      .orderBy(asc(trainingSteps.sortOrder)),
    db.select({ id: sops.id, title: sops.title }).from(sops),
    db.select({ id: recipes.id, name: recipes.name }).from(recipes),
    db
      .select({ pathId: trainingAssignments.pathId, completedAt: trainingAssignments.completedAt })
      .from(trainingAssignments),
  ]);
  const sopTitle = new Map(sopRows.map((s) => [s.id, s.title]));
  const recipeName = new Map(recipeRows.map((r) => [r.id, r.name]));
  return paths.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    archived: p.archived,
    steps: steps
      .filter((s) => s.pathId === p.id)
      .map((s) => ({
        id: s.id,
        kind: s.kind,
        refId: s.refId,
        requiresSignoff: s.requiresSignoff,
        title:
          s.title ||
          (s.kind === "sop" ? sopTitle.get(s.refId ?? "") : s.kind === "recipe" ? recipeName.get(s.refId ?? "") : "") ||
          "Removed item",
        href: s.refId
          ? s.kind === "sop"
            ? `/playbook/procedures/${s.refId}`
            : s.kind === "recipe"
              ? `/recipes/${s.refId}`
              : null
          : null,
      })),
    assigned: assignments.filter((a) => a.pathId === p.id).length,
    completed: assignments.filter((a) => a.pathId === p.id && a.completedAt).length,
  }));
}

export async function getPaths(): Promise<PathRow[]> {
  return loadPaths();
}

export async function getPath(id: string): Promise<PathRow | null> {
  return (await loadPaths([id]))[0] ?? null;
}

async function loadAssignments(where: { userId?: string; pathId?: string; id?: string }): Promise<AssignmentRow[]> {
  const rows = await db
    .select({
      id: trainingAssignments.id,
      pathId: trainingAssignments.pathId,
      userId: trainingAssignments.userId,
      userName: users.name,
      assignedBy: trainingAssignments.assignedBy,
      assignedAt: trainingAssignments.assignedAt,
      completedAt: trainingAssignments.completedAt,
    })
    .from(trainingAssignments)
    .innerJoin(users, eq(users.id, trainingAssignments.userId))
    .where(
      where.id
        ? eq(trainingAssignments.id, where.id)
        : where.userId
          ? eq(trainingAssignments.userId, where.userId)
          : where.pathId
            ? eq(trainingAssignments.pathId, where.pathId)
            : undefined,
    )
    .orderBy(asc(users.name));
  if (!rows.length) return [];
  const [paths, progress] = await Promise.all([
    loadPaths([...new Set(rows.map((r) => r.pathId))]),
    db
      .select()
      .from(trainingProgress)
      .where(inArray(trainingProgress.assignmentId, rows.map((r) => r.id))),
  ]);
  const pathBy = new Map(paths.map((p) => [p.id, p]));
  return rows.map((a) => {
    const path = pathBy.get(a.pathId);
    const mine = new Map(
      progress
        .filter((p) => p.assignmentId === a.id)
        .map((p) => [
          p.stepId,
          {
            learnedAt: p.learnedAt?.getTime() ?? null,
            signedOffAt: p.signedOffAt?.getTime() ?? null,
            signedOffBy: p.signedOffBy,
          },
        ]),
    );
    const steps = (path?.steps ?? []).map((s) => {
      const p = mine.get(s.id);
      return {
        ...s,
        state: stepState(s, p),
        learnedAt: p?.learnedAt ?? null,
        signedOffAt: p?.signedOffAt ?? null,
        signedOffBy: p?.signedOffBy ?? "",
      };
    });
    const sum = summarize(steps.map((s) => s.state));
    return {
      ...a,
      pathName: path?.name ?? "Removed path",
      assignedAt: a.assignedAt.getTime(),
      completedAt: a.completedAt?.getTime() ?? null,
      steps,
      done: sum.done,
      total: sum.total,
      awaiting: sum.awaiting,
    };
  });
}

export const getAssignmentsForUser = (userId: string) => loadAssignments({ userId });
export const getAssignmentsForPath = (pathId: string) => loadAssignments({ pathId });
export const getAllAssignments = () => loadAssignments({});
export async function getAssignment(id: string): Promise<AssignmentRow | null> {
  return (await loadAssignments({ id }))[0] ?? null;
}

/** Active people who use the Playbook, for assigning and the matrix. */
export async function getTrainees(): Promise<{ id: string; name: string; role: Role }[]> {
  const rows = await db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(eq(users.active, true))
    .orderBy(asc(users.name));
  return rows.filter((u) => capabilitiesFor(u.role).viewPlaybook);
}
