import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  componentAmounts,
  customUnits,
  items,
  recipeComponents,
  recipes,
  recipeVariants,
  vendorItems,
  vendors,
} from "@/db/schema";
import {
  costRecipe,
  itemUnitCost,
  type CostContext,
  type CostRecipe,
  type RecipeCost,
} from "@/lib/costing";
import { customUnitMap } from "@/lib/units";
import { ITEMS_TAG, RECIPES_TAG, UNITS_TAG, VENDORS_TAG } from "@/lib/tags";

/**
 * Costs every recipe at once (a shop has tens to hundreds), so sub-recipes
 * are costed once and shared. Refreshes whenever recipes, items, vendor
 * prices or custom units change.
 */
export async function getAllRecipeCosts(): Promise<Record<string, RecipeCost>> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG, ITEMS_TAG, VENDORS_TAG, UNITS_TAG);

  const [recipeRows, variantRows, componentRows, amountRows, itemRows, packRows, unitRows] =
    await Promise.all([
      db
        .select({
          id: recipes.id,
          name: recipes.name,
          yieldQty: recipes.yieldQty,
          yieldUnit: recipes.yieldUnit,
        })
        .from(recipes),
      db.select().from(recipeVariants).orderBy(asc(recipeVariants.sortOrder)),
      db.select().from(recipeComponents).orderBy(asc(recipeComponents.sortOrder)),
      db.select().from(componentAmounts),
      db
        .select({
          id: items.id,
          name: items.name,
          unit: items.unit,
          costExempt: items.costExempt,
        })
        .from(items),
      db
        .select({
          itemId: vendorItems.itemId,
          baseQty: vendorItems.baseQty,
          packPrice: vendorItems.packPrice,
          preferred: vendorItems.preferred,
        })
        .from(vendorItems)
        .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
        .where(eq(vendors.archived, false)),
      db.select().from(customUnits),
    ]);

  const packsByItem = new Map<string, typeof packRows>();
  for (const p of packRows) {
    packsByItem.set(p.itemId, [...(packsByItem.get(p.itemId) ?? []), p]);
  }

  const amountsByComponent = new Map<string, Record<string, number>>();
  for (const a of amountRows) {
    const rec = amountsByComponent.get(a.componentId) ?? {};
    rec[a.variantId] = a.quantity;
    amountsByComponent.set(a.componentId, rec);
  }

  const recipeMap = new Map<string, CostRecipe>(
    recipeRows.map((r) => [r.id, { ...r, variants: [], components: [] }]),
  );
  for (const v of variantRows) {
    recipeMap.get(v.recipeId)?.variants.push({ id: v.id, name: v.name, price: v.price });
  }
  for (const c of componentRows) {
    recipeMap.get(c.recipeId)?.components.push({
      id: c.id,
      itemId: c.itemId,
      subRecipeId: c.subRecipeId,
      unit: c.unit,
      amounts: amountsByComponent.get(c.id) ?? {},
    });
  }

  const ctx: CostContext = {
    items: new Map(
      itemRows.map((i) => [
        i.id,
        {
          id: i.id,
          name: i.name,
          unit: i.unit,
          unitCost: i.costExempt ? 0 : itemUnitCost(packsByItem.get(i.id) ?? []),
        },
      ]),
    ),
    recipes: recipeMap,
    units: customUnitMap(unitRows),
  };

  const memo = new Map<string, RecipeCost | null>();
  const out: Record<string, RecipeCost> = {};
  for (const id of recipeMap.keys()) {
    const cost = costRecipe(id, ctx, memo);
    if (cost) out[id] = cost;
  }
  return out;
}

export async function getRecipeCost(id: string): Promise<RecipeCost | null> {
  return (await getAllRecipeCosts())[id] ?? null;
}
