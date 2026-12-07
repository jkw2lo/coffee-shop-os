import type { ItemCategory, RecipeType } from "@/db/schema";

/** The nine major US food allergens, in label order. */
export const ALLERGENS = [
  "Dairy",
  "Egg",
  "Wheat",
  "Soy",
  "Tree nuts",
  "Peanuts",
  "Sesame",
  "Fish",
  "Shellfish",
] as const;

export const RECIPE_TYPE_LABELS: Record<RecipeType, string> = {
  drink: "Drink",
  food: "Food",
  batch: "Batch / prep",
};

export const RECIPE_TYPE_PLURAL: Record<RecipeType, string> = {
  drink: "Drinks",
  food: "Food",
  batch: "Batch & prep",
};

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  ingredient: "Ingredient",
  packaging: "Packaging",
  retail: "Retail",
};

/** Units offered in pickers. Any text is accepted. */
export const COMMON_UNITS = [
  "g",
  "kg",
  "ml",
  "L",
  "oz",
  "fl oz",
  "lb",
  "each",
  "pump",
  "shot",
  "slice",
  "tsp",
  "tbsp",
  "cup",
  "scoop",
  "batch",
] as const;

export const DRINK_SIZE_PRESETS = [
  "8 oz hot",
  "12 oz hot",
  "16 oz hot",
  "16 oz iced",
  "20 oz iced",
  "24 oz iced",
];
