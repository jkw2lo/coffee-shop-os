import { db } from "@/db";
import { posMappings } from "@/db/schema";
import type { CostContext } from "@/core/costing";
import { loadCostContext } from "@/lib/recipes/cost-data";
import { addSaleUsage, type Usage } from "@/core/usage";
import { getSalesLines, type SaleLine } from "./queries";

export type MatchedSale = SaleLine & { recipeId: string; variantId: string | null };

export type SalesWindow = {
  lines: SaleLine[];
  matched: MatchedSale[];
  /** Sales of POS items not yet matched to a recipe (and not ignored). */
  unmatched: SaleLine[];
  /** Ingredient usage per sales date. */
  dailyUsage: Map<string, Usage>;
  problems: string[];
  ctx: CostContext;
};

/**
 * Sales between two dates (inclusive), matched to recipes and expanded into
 * the ingredients they used, day by day.
 */
export async function loadSalesWindow(
  locationId: string,
  from: string,
  to: string,
  ctx?: CostContext,
): Promise<SalesWindow> {
  const [lines, maps, context] = await Promise.all([
    getSalesLines(locationId, from, to),
    db.select().from(posMappings),
    ctx ? Promise.resolve(ctx) : loadCostContext(),
  ]);
  const byKey = new Map(maps.map((m) => [m.posKey, m]));
  const matched: MatchedSale[] = [];
  const unmatched: SaleLine[] = [];
  const dailyUsage = new Map<string, Usage>();
  const problems = new Set<string>();

  for (const l of lines) {
    const m = byKey.get(l.posKey);
    if (m?.ignored) continue;
    const recipe = m?.recipeId ? context.recipes.get(m.recipeId) : undefined;
    const sizeKnown = !!m?.variantId || (recipe?.variants.length ?? 0) <= 1;
    if (!m || !recipe || !sizeKnown) {
      unmatched.push(l);
      continue;
    }
    matched.push({ ...l, recipeId: recipe.id, variantId: m.variantId });
    let day = dailyUsage.get(l.date);
    if (!day) {
      day = new Map();
      dailyUsage.set(l.date, day);
    }
    addSaleUsage(recipe.id, m.variantId, l.quantity, context, day, problems);
  }
  return { lines, matched, unmatched, dailyUsage, problems: [...problems], ctx: context };
}

/** Sums one item's usage over sales dates after `afterDate` (exclusive). */
export function usageAfter(daily: Map<string, Usage>, itemId: string, afterDate: string | null): number {
  let total = 0;
  for (const [date, usage] of daily) {
    if (afterDate === null || date > afterDate) total += usage.get(itemId) ?? 0;
  }
  return total;
}
