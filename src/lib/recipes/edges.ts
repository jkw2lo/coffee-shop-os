import { db } from "@/db";
import { recipeComponents } from "@/db/schema";
import type { RecipeEdges } from "@/core/recipes/graph";

/** Loads the item/sub-recipe edges for every recipe. Small for one shop. */
export async function loadEdges(): Promise<RecipeEdges> {
  const rows = await db
    .select({
      recipeId: recipeComponents.recipeId,
      itemId: recipeComponents.itemId,
      subRecipeId: recipeComponents.subRecipeId,
    })
    .from(recipeComponents);
  const edges: RecipeEdges = new Map();
  for (const r of rows) {
    let e = edges.get(r.recipeId);
    if (!e) {
      e = { itemIds: [], subRecipeIds: [] };
      edges.set(r.recipeId, e);
    }
    if (r.itemId) e.itemIds.push(r.itemId);
    if (r.subRecipeId) e.subRecipeIds.push(r.subRecipeId);
  }
  return edges;
}
