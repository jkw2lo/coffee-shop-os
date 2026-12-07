/**
 * Recipe costing: what one serving of each size costs, from item prices and
 * sub-recipe batch costs. Pure functions; the data loader lives elsewhere.
 */
import { convert, isCountUnit, type CustomUnit } from "./units";

export type CostItem = {
  id: string;
  name: string;
  unit: string;
  /** Dollars per one base unit (per ml, per g, per each), or null if unpriced. */
  unitCost: number | null;
};

export type CostRecipe = {
  id: string;
  name: string;
  yieldQty: number | null;
  yieldUnit: string | null;
  variants: { id: string; name: string; price: number | null }[];
  components: {
    id: string;
    itemId: string | null;
    subRecipeId: string | null;
    unit: string;
    amounts: Record<string, number>;
  }[];
};

export type LineCost = {
  componentId: string;
  cost: number | null;
  /** Why the cost is unknown, for the owner to fix. */
  problem?: string;
};

export type VariantCost = {
  variantId: string;
  /** Cost of making the recipe once at this size. */
  batchCost: number;
  /** Servings that make: the yield for count units ("12 each"), else 1. */
  servings: number;
  costPerServing: number;
  price: number | null;
  /** Gross margin as a fraction of price, e.g. 0.74. */
  margin: number | null;
  /** Cost as a fraction of price ("food cost %"). */
  costRatio: number | null;
  lines: LineCost[];
  /** False when any line couldn't be costed; totals are then a floor. */
  complete: boolean;
};

export type RecipeCost = {
  recipeId: string;
  variants: VariantCost[];
  /** Cost per yield unit of the first size, used when this is a sub-recipe. */
  costPerYieldUnit: number | null;
  yieldUnit: string;
};

export type CostContext = {
  items: Map<string, CostItem>;
  recipes: Map<string, CostRecipe>;
  units: Map<string, CustomUnit>;
};

export function costRecipe(
  recipeId: string,
  ctx: CostContext,
  memo = new Map<string, RecipeCost | null>(),
  visiting = new Set<string>(),
): RecipeCost | null {
  if (memo.has(recipeId)) return memo.get(recipeId)!;
  const recipe = ctx.recipes.get(recipeId);
  if (!recipe || visiting.has(recipeId)) return null;
  visiting.add(recipeId);

  const yieldUnit = recipe.yieldUnit || "batch";
  const servings =
    recipe.yieldQty && isCountUnit(recipe.yieldUnit) ? recipe.yieldQty : 1;

  const variants: VariantCost[] = recipe.variants.map((v) => {
    const lines: LineCost[] = [];
    let batchCost = 0;
    let complete = true;

    for (const c of recipe.components) {
      const qty = c.amounts[v.id];
      if (qty === undefined) continue;
      const line = costLine(c, qty, ctx, memo, visiting);
      lines.push(line);
      if (line.cost === null) complete = false;
      else batchCost += line.cost;
    }

    const costPerServing = batchCost / servings;
    const price = v.price ?? null;
    return {
      variantId: v.id,
      batchCost,
      servings,
      costPerServing,
      price,
      margin: price ? (price - costPerServing) / price : null,
      costRatio: price ? costPerServing / price : null,
      lines,
      complete,
    };
  });

  visiting.delete(recipeId);

  const first = variants[0];
  const result: RecipeCost = {
    recipeId,
    variants,
    yieldUnit,
    costPerYieldUnit:
      first && first.complete ? first.batchCost / (recipe.yieldQty || 1) : null,
  };
  memo.set(recipeId, result);
  return result;
}

function costLine(
  c: CostRecipe["components"][number],
  qty: number,
  ctx: CostContext,
  memo: Map<string, RecipeCost | null>,
  visiting: Set<string>,
): LineCost {
  if (c.itemId) {
    const item = ctx.items.get(c.itemId);
    if (!item) return { componentId: c.id, cost: null, problem: "Item not found" };
    if (item.unitCost === null) {
      return { componentId: c.id, cost: null, problem: `No price for ${item.name}` };
    }
    const baseQty = convert(qty, c.unit, item.unit, ctx.units);
    if (baseQty === null) {
      return {
        componentId: c.id,
        cost: null,
        problem: `Can't convert ${c.unit} to ${item.unit}`,
      };
    }
    return { componentId: c.id, cost: baseQty * item.unitCost };
  }

  if (c.subRecipeId) {
    const sub = costRecipe(c.subRecipeId, ctx, memo, visiting);
    const subRecipe = ctx.recipes.get(c.subRecipeId);
    if (!sub || !subRecipe) {
      return { componentId: c.id, cost: null, problem: "Sub-recipe not costed" };
    }
    if (sub.costPerYieldUnit === null) {
      return {
        componentId: c.id,
        cost: null,
        problem: `${subRecipe.name} is missing prices`,
      };
    }
    const inYield = convert(qty, c.unit, sub.yieldUnit, ctx.units);
    if (inYield === null) {
      return {
        componentId: c.id,
        cost: null,
        problem: `Can't convert ${c.unit} to ${sub.yieldUnit}`,
      };
    }
    return { componentId: c.id, cost: inYield * sub.costPerYieldUnit };
  }

  return { componentId: c.id, cost: null, problem: "Empty row" };
}

/**
 * The cost of one base unit of an item, from its vendor packs: the preferred
 * pack if there is one, otherwise the cheapest per unit.
 */
export function itemUnitCost(
  packs: { baseQty: number; packPrice: number; preferred: boolean }[],
): number | null {
  const valid = packs.filter((p) => p.baseQty > 0 && p.packPrice >= 0);
  if (!valid.length) return null;
  const preferred = valid.find((p) => p.preferred);
  if (preferred) return preferred.packPrice / preferred.baseQty;
  return Math.min(...valid.map((p) => p.packPrice / p.baseQty));
}
