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
  /** Counted as free in recipe costs, e.g. tap water or house ice. */
  costExempt: integer("cost_exempt", { mode: "boolean" }).notNull().default(false),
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
  /** Menu price for one serving of this size, in dollars. */
  price: real("price"),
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

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** A supplier the shop orders from. */
export const vendors = sqliteTable("vendors", {
  id: id(),
  name: text("name").notNull().unique(),
  repName: text("rep_name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  accountNumber: text("account_number").notNull().default(""),
  /** Ordering portal or website. */
  website: text("website").notNull().default(""),
  /** Days the shop places orders with this vendor. */
  orderDays: text("order_days", { mode: "json" })
    .$type<Weekday[]>()
    .notNull()
    .default(sql`'[]'`),
  /** Latest time an order is accepted on an order day, "HH:MM" 24-hour. */
  cutoffTime: text("cutoff_time"),
  deliveryDays: text("delivery_days", { mode: "json" })
    .$type<Weekday[]>()
    .notNull()
    .default(sql`'[]'`),
  /** Minimum order value in dollars. */
  minimumOrder: real("minimum_order"),
  paymentTerms: text("payment_terms").notNull().default(""),
  notes: text("notes").notNull().default(""),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

/**
 * An item as a vendor sells it: the pack ("case of 12 × 32 fl oz") and its
 * price. One item can have several vendors; the preferred one sets its cost.
 */
export const vendorItems = sqliteTable("vendor_items", {
  id: id(),
  vendorId: text("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  itemId: text("item_id")
    .notNull()
    .references(() => items.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().default(""),
  /** Inner units per pack, e.g. 12 bottles. */
  packCount: real("pack_count").notNull().default(1),
  /** Size of each inner unit, e.g. 32 … */
  innerSize: real("inner_size").notNull(),
  /** … in this unit, e.g. fl oz. */
  innerUnit: text("inner_unit").notNull(),
  /** The whole pack in the item's base unit, e.g. 11,356 ml. */
  baseQty: real("base_qty").notNull(),
  packPrice: real("pack_price").notNull(),
  preferred: integer("preferred", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

/** Every price a vendor item has had, newest last. */
export const vendorItemPrices = sqliteTable("vendor_item_prices", {
  id: id(),
  vendorItemId: text("vendor_item_id")
    .notNull()
    .references(() => vendorItems.id, { onDelete: "cascade" }),
  price: real("price").notNull(),
  recordedAt: integer("recorded_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/**
 * Shop-defined units recipes can use, e.g. 1 pump = 7.5 ml, 1 scoop = 30 g.
 * Lets costing convert "2 pumps of vanilla syrup" into millilitres.
 */
export const customUnits = sqliteTable("custom_units", {
  id: id(),
  name: text("name").notNull().unique(),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
});
