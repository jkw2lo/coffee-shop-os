import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiReports, type AiReportKind } from "@/db/schema";

/** Newest reports of one kind, for the AI helper page and the Today nudge. */
export async function latestReports(kind: AiReportKind, limit = 5) {
  return db.select().from(aiReports).where(eq(aiReports.kind, kind)).orderBy(desc(aiReports.createdAt)).limit(limit);
}
