import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
};

/**
 * A shop location. The app is built single-location first: one row exists by
 * default, and location pickers only appear once a second one is added.
 */
export const locations = sqliteTable("locations", {
  id: id(),
  name: text("name").notNull(),
  ...timestamps,
});

export const ITEM_CATEGORIES = ["ingredient", "packaging", "retail"] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

/**
 * Anything the shop buys and tracks: ingredients, packaging, retail goods.
 * Items are the centre of the data model — vendors, recipes, counts and
 * orders all point here (vendor and inventory tables arrive with Stock).
 */
export const items = sqliteTable("items", {
  id: id(),
  name: text("name").notNull().unique(),
  category: text("category", { enum: ITEM_CATEGORIES })
    .notNull()
    .default("ingredient"),
  /** Base unit recipes measure this item in, e.g. g, ml, each. */
  unit: text("unit").notNull().default("g"),
  allergens: text("allergens", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
  notes: text("notes"),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

export const RECIPE_TYPES = ["drink", "food", "batch"] as const;
export type RecipeType = (typeof RECIPE_TYPES)[number];

export const RECIPE_STATUSES = ["active", "draft", "archived"] as const;
export type RecipeStatus = (typeof RECIPE_STATUSES)[number];

export const recipes = sqliteTable("recipes", {
  id: id(),
  name: text("name").notNull(),
  type: text("type", { enum: RECIPE_TYPES }).notNull(),
  /** Free-form menu grouping, e.g. Espresso, Cold coffee, Pastry, Syrups. */
  category: text("category").notNull().default(""),
  description: text("description").notNull().default(""),
  /** What one batch makes, e.g. 1.6 L or 12 each. Used for scaling. */
  yieldQty: real("yield_qty"),
  yieldUnit: text("yield_unit"),
  prepMinutes: integer("prep_minutes"),
  /** Standards and tips: "Milk should be 140–150°F", "Sub any alt milk 1:1". */
  notes: text("notes").notNull().default(""),
  status: text("status", { enum: RECIPE_STATUSES }).notNull().default("active"),
  version: integer("version").notNull().default(1),
  ...timestamps,
});

/** Sizes or serving variants, e.g. "12 oz hot", "16 oz iced". At least one. */
export const recipeVariants = sqliteTable("recipe_variants", {
  id: id(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * One row of a recipe: either a purchased item or another recipe used as a
 * sub-recipe (house syrup, cold brew concentrate, an espresso shot).
 */
export const recipeComponents = sqliteTable("recipe_components", {
  id: id(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  itemId: text("item_id").references(() => items.id),
  subRecipeId: text("sub_recipe_id").references(() => recipes.id),
  unit: text("unit").notNull(),
  note: text("note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** How much of a component each variant uses. Missing row = not used. */
export const componentAmounts = sqliteTable(
  "component_amounts",
  {
    componentId: text("component_id")
      .notNull()
      .references(() => recipeComponents.id, { onDelete: "cascade" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => recipeVariants.id, { onDelete: "cascade" }),
    quantity: real("quantity").notNull(),
  },
  (t) => [primaryKey({ columns: [t.componentId, t.variantId] })],
);

export const recipeSteps = sqliteTable("recipe_steps", {
  id: id(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  text: text("text").notNull(),
});

/** A snapshot of the recipe at each saved version, with what changed. */
export const recipeVersions = sqliteTable("recipe_versions", {
  id: id(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  changeNote: text("change_note").notNull().default(""),
  changedBy: text("changed_by").notNull().default(""),
  snapshot: text("snapshot", { mode: "json" }).notNull(),
  createdAt: timestamps.createdAt,
});
