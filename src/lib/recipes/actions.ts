"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { items, recipes } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { RecipeSaveError, writeRecipe } from "./mutations";
import { loadEdges } from "./edges";
import { ITEMS_TAG, RECIPES_TAG } from "@/lib/tags";
import { getRecipe } from "./queries";
import { currentVersion, recordRead } from "@/lib/training/receipts";
import type { ItemOption } from "@/core/recipes/types";
import {
  itemInputSchema,
  recipeInputSchema,
  type RecipeInput,
} from "@/core/recipes/validation";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function zodFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export async function saveRecipe(
  raw: RecipeInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) {
    return { ok: false, error: "You don't have permission to edit recipes." };
  }

  const parsed = recipeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the highlighted fields.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }

  try {
    const id = await writeRecipe(db, parsed.data, {
      changedBy: user.name,
      edges: await loadEdges(),
    });
    // The person who made the change has obviously read it.
    const version = await currentVersion("recipe", id);
    if (version !== null) await recordRead(user.id, "recipe", id, version);
    updateTag(RECIPES_TAG);
    return { ok: true, data: { id } };
  } catch (err) {
    if (err instanceof RecipeSaveError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Something went wrong saving the recipe." };
  }
}

export async function setRecipeArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) {
    return { ok: false, error: "You don't have permission to edit recipes." };
  }
  await db
    .update(recipes)
    .set({ status: archived ? "archived" : "active", updatedAt: new Date() })
    .where(eq(recipes.id, id));
  updateTag(RECIPES_TAG);
  return { ok: true, data: null };
}

export async function duplicateRecipe(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) {
    return { ok: false, error: "You don't have permission to edit recipes." };
  }
  const source = await getRecipe(id);
  if (!source) return { ok: false, error: "That recipe no longer exists." };

  const variantIds = new Map(
    source.variants.map((v) => [v.id, crypto.randomUUID()]),
  );
  const input: RecipeInput = {
    name: `${source.name} (copy)`,
    type: source.type,
    category: source.category,
    description: source.description,
    yieldQty: source.yieldQty,
    yieldUnit: source.yieldUnit,
    prepMinutes: source.prepMinutes,
    notes: source.notes,
    status: "draft",
    changeNote: `Duplicated from ${source.name}`,
    variants: source.variants.map((v) => ({
      id: variantIds.get(v.id)!,
      name: v.name,
      price: v.price,
    })),
    components: source.components.map((c) => ({
      id: crypto.randomUUID(),
      itemId: c.kind === "item" ? c.refId : null,
      subRecipeId: c.kind === "recipe" ? c.refId : null,
      unit: c.unit,
      note: c.note,
      amounts: Object.fromEntries(
        Object.entries(c.amounts).map(([vid, q]) => [variantIds.get(vid)!, q]),
      ),
    })),
    steps: source.steps.map((s) => ({ id: crypto.randomUUID(), text: s.text, photo: s.photo })),
  };
  return saveRecipe(input);
}

export async function createItem(
  raw: unknown,
): Promise<ActionResult<ItemOption>> {
  const user = await getCurrentUser();
  if (!user.canEditRecipes) {
    return { ok: false, error: "You don't have permission to add items." };
  }
  const parsed = itemInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the item details.",
    };
  }
  const existing = await db.query.items.findFirst({
    where: eq(items.name, parsed.data.name),
  });
  if (existing) {
    return { ok: false, error: `"${parsed.data.name}" already exists.` };
  }
  const [row] = await db
    .insert(items)
    .values(parsed.data)
    .returning({
      id: items.id,
      name: items.name,
      category: items.category,
      unit: items.unit,
      allergens: items.allergens,
    });
  updateTag(ITEMS_TAG);
  return { ok: true, data: row };
}
