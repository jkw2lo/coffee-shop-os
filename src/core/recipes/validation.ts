import { z } from "zod";
import {
  ITEM_CATEGORIES,
  RECIPE_TYPES,
} from "@/db/schema";
import { ALLERGENS } from "./constants";

const trimmed = (max: number) => z.string().trim().max(max);

const optionalNumber = z
  .number()
  .positive("Must be greater than zero")
  .finite()
  .nullable();

export const recipeInputSchema = z
  .object({
    id: z.uuid().optional(),
    name: trimmed(120).min(1, "Give the recipe a name"),
    type: z.enum(RECIPE_TYPES),
    category: trimmed(60),
    description: trimmed(2000),
    yieldQty: optionalNumber,
    yieldUnit: trimmed(30).nullable(),
    prepMinutes: z.number().int().min(0).max(10_000).nullable(),
    notes: trimmed(4000),
    status: z.enum(["active", "draft"]),
    changeNote: trimmed(300),
    variants: z
      .array(
        z.object({
          id: z.uuid(),
          name: trimmed(60).min(1, "Name each size"),
          price: z.number().nonnegative("Price can't be negative").finite().nullable(),
        }),
      )
      .min(1, "Add at least one size")
      .max(12),
    components: z
      .array(
        z
          .object({
            id: z.uuid(),
            itemId: z.uuid().nullable(),
            subRecipeId: z.uuid().nullable(),
            unit: trimmed(30).min(1, "Add a unit"),
            note: trimmed(200),
            amounts: z.record(z.uuid(), z.number().nonnegative().finite()),
          })
          .refine((c) => (c.itemId === null) !== (c.subRecipeId === null), {
            message: "Pick an ingredient or a sub-recipe for every row",
          }),
      )
      .max(60),
    steps: z
      .array(z.object({ id: z.uuid(), text: trimmed(1000).min(1), photo: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/, "Bad photo").nullable().optional() }))
      .max(60),
    /** Ask staff to read and confirm this change. */
    notify: z.boolean().optional(),
  })
  .superRefine((r, ctx) => {
    const variantIds = new Set(r.variants.map((v) => v.id));
    r.components.forEach((c, i) => {
      for (const key of Object.keys(c.amounts)) {
        if (!variantIds.has(key)) {
          ctx.addIssue({
            code: "custom",
            path: ["components", i, "amounts"],
            message: "Amount refers to a size that no longer exists",
          });
        }
      }
      if (r.id && c.subRecipeId === r.id) {
        ctx.addIssue({
          code: "custom",
          path: ["components", i],
          message: "A recipe can't use itself as a sub-recipe",
        });
      }
    });
  });

export type RecipeInput = z.infer<typeof recipeInputSchema>;

export const itemInputSchema = z.object({
  name: trimmed(120).min(1, "Give the item a name"),
  category: z.enum(ITEM_CATEGORIES),
  unit: trimmed(30).min(1, "Add a unit"),
  allergens: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
});

export type ItemInput = z.infer<typeof itemInputSchema>;
