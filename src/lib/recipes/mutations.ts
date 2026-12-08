import { eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import {
  componentAmounts,
  items,
  recipeComponents,
  recipes,
  recipeSteps,
  recipeVariants,
  recipeVersions,
} from "@/db/schema";
import { wouldCreateCycle, type RecipeEdges } from "@/core/recipes/graph";
import type { RecipeInput } from "@/core/recipes/validation";

export class RecipeSaveError extends Error {}

/**
 * Creates or replaces a recipe and records a version snapshot.
 * Child rows keep the ids the client sent, so they stay stable across saves.
 * Framework-free so the seed script can use it too.
 */
export async function writeRecipe(
  db: Db,
  input: RecipeInput,
  opts: { changedBy: string; edges: RecipeEdges },
): Promise<string> {
  const recipeId = input.id ?? crypto.randomUUID();

  const subIds = [
    ...new Set(input.components.map((c) => c.subRecipeId).filter((x) => x !== null)),
  ];
  const itemIds = [
    ...new Set(input.components.map((c) => c.itemId).filter((x) => x !== null)),
  ];

  for (const sub of subIds) {
    if (wouldCreateCycle(recipeId, sub, opts.edges)) {
      throw new RecipeSaveError(
        "One of the sub-recipes already uses this recipe, which would create a loop.",
      );
    }
  }

  return db.transaction(async (tx) => {
    if (itemIds.length) {
      const found = await tx
        .select({ id: items.id })
        .from(items)
        .where(inArray(items.id, itemIds));
      if (found.length !== itemIds.length) {
        throw new RecipeSaveError("An ingredient on this recipe no longer exists.");
      }
    }
    if (subIds.length) {
      const found = await tx
        .select({ id: recipes.id })
        .from(recipes)
        .where(inArray(recipes.id, subIds));
      if (found.length !== subIds.length) {
        throw new RecipeSaveError("A sub-recipe on this recipe no longer exists.");
      }
    }

    const existing = input.id
      ? await tx.query.recipes.findFirst({ where: eq(recipes.id, input.id) })
      : undefined;
    if (input.id && !existing) {
      throw new RecipeSaveError("This recipe was deleted.");
    }
    const version = existing ? existing.version + 1 : 1;

    const fields = {
      name: input.name,
      type: input.type,
      category: input.category,
      description: input.description,
      yieldQty: input.yieldQty,
      yieldUnit: input.yieldUnit || null,
      prepMinutes: input.prepMinutes,
      notes: input.notes,
      status: input.status,
      version,
      updatedAt: new Date(),
    };

    if (existing) {
      await tx.update(recipes).set(fields).where(eq(recipes.id, recipeId));
      const oldComponents = await tx
        .select({ id: recipeComponents.id })
        .from(recipeComponents)
        .where(eq(recipeComponents.recipeId, recipeId));
      if (oldComponents.length) {
        await tx.delete(componentAmounts).where(
          inArray(
            componentAmounts.componentId,
            oldComponents.map((c) => c.id),
          ),
        );
      }
      await tx
        .delete(recipeComponents)
        .where(eq(recipeComponents.recipeId, recipeId));
      await tx.delete(recipeVariants).where(eq(recipeVariants.recipeId, recipeId));
      await tx.delete(recipeSteps).where(eq(recipeSteps.recipeId, recipeId));
    } else {
      await tx.insert(recipes).values({ id: recipeId, ...fields });
    }

    await tx.insert(recipeVariants).values(
      input.variants.map((v, i) => ({
        id: v.id,
        recipeId,
        name: v.name,
        price: v.price,
        sortOrder: i,
      })),
    );

    if (input.components.length) {
      await tx.insert(recipeComponents).values(
        input.components.map((c, i) => ({
          id: c.id,
          recipeId,
          itemId: c.itemId,
          subRecipeId: c.subRecipeId,
          unit: c.unit,
          note: c.note,
          sortOrder: i,
        })),
      );
      const amountRows = input.components.flatMap((c) =>
        Object.entries(c.amounts).map(([variantId, quantity]) => ({
          componentId: c.id,
          variantId,
          quantity,
        })),
      );
      if (amountRows.length) await tx.insert(componentAmounts).values(amountRows);
    }

    if (input.steps.length) {
      await tx.insert(recipeSteps).values(
        input.steps.map((s, i) => ({
          id: s.id,
          recipeId,
          text: s.text,
          photo: s.photo ?? null,
          sortOrder: i,
        })),
      );
    }

    await tx.insert(recipeVersions).values({
      recipeId,
      version,
      changeNote:
        input.changeNote || (existing ? "Updated" : "Created"),
      changedBy: opts.changedBy,
      notify: input.notify ?? false,
      snapshot: { ...input, id: recipeId },
    });

    return recipeId;
  });
}
