import { asc, desc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  componentAmounts,
  items,
  recipeComponents,
  recipes,
  recipeSteps,
  recipeVariants,
  recipeVersions,
} from "@/db/schema";
import { loadEdges } from "./edges";
import { rollUpAllergens, sortAllergens } from "@/core/recipes/graph";
import type {
  ItemOption,
  RecipeDetail,
  RecipeListEntry,
  RecipeOption,
} from "@/core/recipes/types";

import { ITEMS_TAG, RECIPES_TAG } from "@/lib/tags";

async function loadItemAllergens() {
  const rows = await db
    .select({ id: items.id, allergens: items.allergens })
    .from(items);
  return new Map(rows.map((r) => [r.id, r.allergens]));
}

export async function getRecipeList(): Promise<RecipeListEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG, ITEMS_TAG);

  const [rows, variants, edges, itemAllergens] = await Promise.all([
    db.select().from(recipes).orderBy(asc(recipes.name)),
    db
      .select()
      .from(recipeVariants)
      .orderBy(asc(recipeVariants.sortOrder)),
    loadEdges(),
    loadItemAllergens(),
  ]);

  const variantsByRecipe = new Map<string, string[]>();
  for (const v of variants) {
    const list = variantsByRecipe.get(v.recipeId) ?? [];
    list.push(v.name);
    variantsByRecipe.set(v.recipeId, list);
  }

  const memo = new Map<string, Set<string>>();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    category: r.category,
    description: r.description,
    status: r.status,
    variants: variantsByRecipe.get(r.id) ?? [],
    allergens: sortAllergens(rollUpAllergens(r.id, edges, itemAllergens, memo)),
    updatedAt: r.updatedAt.getTime(),
  }));
}

export async function getRecipe(id: string): Promise<RecipeDetail | null> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG, ITEMS_TAG);

  const recipe = await db.query.recipes.findFirst({
    where: eq(recipes.id, id),
  });
  if (!recipe) return null;

  const [variants, components, steps, history, edges, itemAllergens, users] =
    await Promise.all([
      db
        .select()
        .from(recipeVariants)
        .where(eq(recipeVariants.recipeId, id))
        .orderBy(asc(recipeVariants.sortOrder)),
      db
        .select({
          id: recipeComponents.id,
          itemId: recipeComponents.itemId,
          subRecipeId: recipeComponents.subRecipeId,
          unit: recipeComponents.unit,
          note: recipeComponents.note,
          itemName: items.name,
          itemCategory: items.category,
        })
        .from(recipeComponents)
        .leftJoin(items, eq(items.id, recipeComponents.itemId))
        .where(eq(recipeComponents.recipeId, id))
        .orderBy(asc(recipeComponents.sortOrder)),
      db
        .select({ id: recipeSteps.id, text: recipeSteps.text, photo: recipeSteps.photo })
        .from(recipeSteps)
        .where(eq(recipeSteps.recipeId, id))
        .orderBy(asc(recipeSteps.sortOrder)),
      db
        .select({
          id: recipeVersions.id,
          version: recipeVersions.version,
          changeNote: recipeVersions.changeNote,
          changedBy: recipeVersions.changedBy,
          createdAt: recipeVersions.createdAt,
        })
        .from(recipeVersions)
        .where(eq(recipeVersions.recipeId, id))
        .orderBy(desc(recipeVersions.version))
        .limit(20),
      loadEdges(),
      loadItemAllergens(),
      db
        .select({
          recipeId: recipeComponents.recipeId,
          name: recipes.name,
        })
        .from(recipeComponents)
        .innerJoin(recipes, eq(recipes.id, recipeComponents.recipeId))
        .where(eq(recipeComponents.subRecipeId, id)),
    ]);

  const amounts = components.length
    ? await db
        .select()
        .from(componentAmounts)
        .where(
          inArray(
            componentAmounts.componentId,
            components.map((c) => c.id),
          ),
        )
    : [];
  const amountsByComponent = new Map<string, Record<string, number>>();
  for (const a of amounts) {
    const rec = amountsByComponent.get(a.componentId) ?? {};
    rec[a.variantId] = a.quantity;
    amountsByComponent.set(a.componentId, rec);
  }

  const subIds = components
    .map((c) => c.subRecipeId)
    .filter((x): x is string => !!x);
  const subNames = new Map<string, string>();
  if (subIds.length) {
    const subs = await db
      .select({ id: recipes.id, name: recipes.name })
      .from(recipes)
      .where(inArray(recipes.id, subIds));
    for (const s of subs) subNames.set(s.id, s.name);
  }

  const usedIn = new Map<string, string>();
  for (const u of users) usedIn.set(u.recipeId, u.name);

  return {
    id: recipe.id,
    name: recipe.name,
    type: recipe.type,
    category: recipe.category,
    description: recipe.description,
    yieldQty: recipe.yieldQty,
    yieldUnit: recipe.yieldUnit,
    prepMinutes: recipe.prepMinutes,
    notes: recipe.notes,
    status: recipe.status,
    version: recipe.version,
    updatedAt: recipe.updatedAt.getTime(),
    variants: variants.map((v) => ({ id: v.id, name: v.name, price: v.price })),
    components: components.map((c) => ({
      id: c.id,
      kind: c.subRecipeId ? "recipe" : "item",
      refId: (c.subRecipeId ?? c.itemId)!,
      name: c.subRecipeId
        ? (subNames.get(c.subRecipeId) ?? "Missing recipe")
        : (c.itemName ?? "Missing item"),
      category: c.subRecipeId ? "recipe" : (c.itemCategory ?? "ingredient"),
      unit: c.unit,
      note: c.note,
      amounts: amountsByComponent.get(c.id) ?? {},
    })),
    steps,
    allergens: sortAllergens(rollUpAllergens(id, edges, itemAllergens)),
    usedIn: [...usedIn].map(([rid, name]) => ({ id: rid, name })),
    history: history.map((h) => ({
      ...h,
      createdAt: h.createdAt.getTime(),
    })),
  };
}

export async function getItemOptions(): Promise<ItemOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(ITEMS_TAG);
  const rows = await db
    .select({
      id: items.id,
      name: items.name,
      category: items.category,
      unit: items.unit,
      allergens: items.allergens,
    })
    .from(items)
    .where(eq(items.archived, false))
    .orderBy(asc(items.name));
  return rows;
}

export async function getRecipeOptions(): Promise<RecipeOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG);
  const rows = await db
    .select({
      id: recipes.id,
      name: recipes.name,
      type: recipes.type,
      yieldUnit: recipes.yieldUnit,
      status: recipes.status,
    })
    .from(recipes)
    .orderBy(asc(recipes.name));
  return rows
    .filter((r) => r.status !== "archived")
    .map((r) => ({ id: r.id, name: r.name, type: r.type, yieldUnit: r.yieldUnit }));
}

export async function getCategories(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG);
  const rows = await db
    .selectDistinct({ category: recipes.category })
    .from(recipes)
    .orderBy(asc(recipes.category));
  return rows.map((r) => r.category).filter(Boolean);
}
