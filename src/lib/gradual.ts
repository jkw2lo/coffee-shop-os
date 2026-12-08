import { and, count, countDistinct, eq, isNotNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { checklistRuns, inventoryCounts, purchaseOrders, recipes, salesImports, sops, users, vendorItems } from "@/db/schema";
import { nextSuggestion, type FeatureId, type GradualState } from "@/core/features";

const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/** How far the shop is toward each step-by-step milestone. */
export async function getGradualProgress(): Promise<Record<FeatureId, number>> {
  const [recipeCount, checklistDays, procedures, prices, counts, received, imports, people] = await Promise.all([
    n(db.select({ n: count() }).from(recipes).where(ne(recipes.status, "archived"))),
    n(db.select({ n: countDistinct(checklistRuns.date) }).from(checklistRuns).where(isNotNull(checklistRuns.completedAt))),
    n(db.select({ n: count() }).from(sops).where(ne(sops.status, "archived"))),
    n(db.select({ n: count() }).from(vendorItems)),
    n(db.select({ n: count() }).from(inventoryCounts).where(isNotNull(inventoryCounts.completedAt))),
    n(db.select({ n: count() }).from(purchaseOrders).where(and(eq(purchaseOrders.status, "received")))),
    n(db.select({ n: count() }).from(salesImports)),
    n(db.select({ n: count() }).from(users).where(eq(users.active, true))),
  ]);
  return {
    checklists: recipeCount,
    procedures: checklistDays,
    training: procedures,
    timeclock: people,
    vendors: recipeCount,
    inventory: prices,
    upkeep: counts,
    sales: received,
    brand: imports,
  };
}

/** The next feature to suggest in step-by-step mode, given the shop's current choice. */
export async function getGradualSuggestion(state: GradualState) {
  const progress = await getGradualProgress();
  return nextSuggestion(state, progress, Date.now());
}
