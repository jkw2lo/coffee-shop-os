/**
 * Theoretical usage: what the recipes say was used to make what was sold.
 * Pure functions over the same recipe graph that costing uses.
 */
import type { CostContext, CostRecipe } from "./costing";
import { convert, isCountUnit } from "./units";

export type Usage = Map<string, number>; // itemId → quantity in the item's base unit

function addBatches(
  recipe: CostRecipe,
  variantId: string | null,
  batches: number,
  ctx: CostContext,
  out: Usage,
  problems: Set<string>,
  depth: number,
) {
  if (depth > 8) {
    problems.add(`${recipe.name} nests too deeply`);
    return;
  }
  const vid = variantId ?? recipe.variants[0]?.id;
  if (!vid) return;
  for (const c of recipe.components) {
    const amount = c.amounts[vid];
    if (amount === undefined) continue;
    const qty = amount * batches;
    if (c.itemId) {
      const item = ctx.items.get(c.itemId);
      if (!item) continue;
      const base = convert(qty, c.unit, item.unit, ctx.units);
      if (base === null) {
        problems.add(`Can't convert ${c.unit} to ${item.unit} for ${item.name}`);
        continue;
      }
      out.set(item.id, (out.get(item.id) ?? 0) + base);
    } else if (c.subRecipeId) {
      const sub = ctx.recipes.get(c.subRecipeId);
      if (!sub) continue;
      const yieldUnit = sub.yieldUnit || "batch";
      const inYield = convert(qty, c.unit, yieldUnit, ctx.units);
      if (inYield === null) {
        problems.add(`Can't convert ${c.unit} to ${yieldUnit} for ${sub.name}`);
        continue;
      }
      addBatches(sub, null, inYield / (sub.yieldQty || 1), ctx, out, problems, depth + 1);
    }
  }
}

/**
 * Adds the ingredients used to make `quantity` servings of a recipe size.
 * A recipe that yields a count ("12 each") is divided into that many servings.
 */
export function addSaleUsage(
  recipeId: string,
  variantId: string | null,
  quantity: number,
  ctx: CostContext,
  out: Usage,
  problems: Set<string> = new Set(),
) {
  const recipe = ctx.recipes.get(recipeId);
  if (!recipe) return;
  const servings = recipe.yieldQty && isCountUnit(recipe.yieldUnit) ? recipe.yieldQty : 1;
  addBatches(recipe, variantId, quantity / servings, ctx, out, problems, 0);
}

export type VarianceInput = {
  /** All quantities in base units. */
  start: number;
  received: number;
  wasted: number;
  used: number;
  end: number;
  unitCost: number | null;
};

export type VarianceResult = {
  expected: number;
  /** Actual minus expected: negative means stock went missing. */
  variance: number;
  value: number | null;
};

export function computeVariance(v: VarianceInput): VarianceResult {
  const expected = v.start + v.received - v.wasted - v.used;
  const variance = v.end - expected;
  return {
    expected,
    variance,
    value: v.unitCost === null ? null : variance * v.unitCost,
  };
}
