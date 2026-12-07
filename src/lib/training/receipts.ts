import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { readReceipts, recipes, recipeVersions, sops, sopVersions, users } from "@/db/schema";
import { capabilitiesFor } from "@/lib/auth/permissions";
import type { CurrentUser } from "@/lib/session";

export type DocType = "recipe" | "sop";

export type PendingRead = {
  docType: DocType;
  docId: string;
  title: string;
  version: number;
  changeNote: string;
  changedBy: string;
  changedAt: number;
};

type Announced = PendingRead;

/**
 * The newest change to each published recipe or procedure that staff were
 * asked to read.
 */
async function latestAnnounced(): Promise<Announced[]> {
  const [rv, sv] = await Promise.all([
    db
      .select({
        docId: recipeVersions.recipeId,
        version: recipeVersions.version,
        changeNote: recipeVersions.changeNote,
        changedBy: recipeVersions.changedBy,
        createdAt: recipeVersions.createdAt,
        title: recipes.name,
        status: recipes.status,
      })
      .from(recipeVersions)
      .innerJoin(recipes, eq(recipes.id, recipeVersions.recipeId))
      .where(eq(recipeVersions.notify, true)),
    db
      .select({
        docId: sopVersions.sopId,
        version: sopVersions.version,
        changeNote: sopVersions.changeNote,
        changedBy: sopVersions.changedBy,
        createdAt: sopVersions.createdAt,
        title: sops.title,
        status: sops.status,
      })
      .from(sopVersions)
      .innerJoin(sops, eq(sops.id, sopVersions.sopId))
      .where(eq(sopVersions.notify, true)),
  ]);
  const latest = new Map<string, Announced>();
  const add = (docType: DocType, rows: typeof rv) => {
    for (const r of rows) {
      if (r.status !== "active") continue;
      const key = `${docType}:${r.docId}`;
      const prev = latest.get(key);
      if (!prev || r.version > prev.version) {
        latest.set(key, {
          docType,
          docId: r.docId,
          title: r.title,
          version: r.version,
          changeNote: r.changeNote,
          changedBy: r.changedBy,
          changedAt: r.createdAt.getTime(),
        });
      }
    }
  };
  add("recipe", rv);
  add("sop", sv);
  return [...latest.values()];
}

/**
 * Changes this person hasn't confirmed yet. Only changes made after they
 * joined count: new hires learn current recipes through training instead.
 */
export async function getPendingReads(user: CurrentUser): Promise<PendingRead[]> {
  if (!user.can.viewRecipes && !user.can.viewPlaybook) return [];
  const [announced, me, receipts] = await Promise.all([
    latestAnnounced(),
    db.query.users.findFirst({ where: eq(users.id, user.id) }),
    db.select().from(readReceipts).where(eq(readReceipts.userId, user.id)),
  ]);
  const joined = me?.createdAt.getTime() ?? 0;
  const read = new Map(receipts.map((r) => [`${r.docType}:${r.docId}`, r.version]));
  return announced
    .filter((a) => (a.docType === "recipe" ? user.can.viewRecipes : user.can.viewPlaybook))
    .filter((a) => a.changedAt >= joined)
    .filter((a) => (read.get(`${a.docType}:${a.docId}`) ?? 0) < a.version)
    .sort((a, b) => b.changedAt - a.changedAt);
}

export type ReadStatus = {
  version: number;
  changeNote: string;
  changedAt: number;
  read: { name: string; readAt: number }[];
  unread: string[];
};

/** For managers: who has and hasn't read the latest announced change. */
export async function getReadStatus(docType: DocType, docId: string): Promise<ReadStatus | null> {
  const a = (await latestAnnounced()).find((x) => x.docType === docType && x.docId === docId);
  if (!a) return null;
  const [people, receipts] = await Promise.all([
    db.select().from(users).where(eq(users.active, true)),
    db
      .select()
      .from(readReceipts)
      .where(and(eq(readReceipts.docType, docType), eq(readReceipts.docId, docId))),
  ]);
  const byUser = new Map(receipts.map((r) => [r.userId, r]));
  const audience = people.filter((p) => {
    const can = capabilitiesFor(p.role);
    return (docType === "recipe" ? can.viewRecipes : can.viewPlaybook) && p.createdAt.getTime() <= a.changedAt;
  });
  const read: ReadStatus["read"] = [];
  const unread: string[] = [];
  for (const p of audience) {
    const r = byUser.get(p.id);
    if (r && r.version >= a.version) read.push({ name: p.name, readAt: r.readAt.getTime() });
    else unread.push(p.name);
  }
  return { version: a.version, changeNote: a.changeNote, changedAt: a.changedAt, read, unread };
}

/** Records that a user has read the current version (used after saving, too). */
export async function recordRead(userId: string, docType: DocType, docId: string, version: number) {
  await db
    .insert(readReceipts)
    .values({ userId, docType, docId, version, readAt: new Date() })
    .onConflictDoUpdate({
      target: [readReceipts.userId, readReceipts.docType, readReceipts.docId],
      set: { version, readAt: new Date() },
    });
}

export async function currentVersion(docType: DocType, docId: string): Promise<number | null> {
  if (docType === "recipe") {
    const r = await db.select({ v: recipes.version }).from(recipes).where(eq(recipes.id, docId));
    return r[0]?.v ?? null;
  }
  const r = await db.select({ v: sops.version }).from(sops).where(eq(sops.id, docId));
  return r[0]?.v ?? null;
}

