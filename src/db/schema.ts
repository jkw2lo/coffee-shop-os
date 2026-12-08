import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  uniqueIndex,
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
  /** IANA timezone, e.g. America/New_York. Decides what "today" means. */
  timezone: text("timezone").notNull().default("America/New_York"),
  /** ISO currency code prices are shown in, e.g. USD or CNY. */
  currency: text("currency").notNull().default("USD"),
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
  /** Uploaded photo file name, served from /api/uploads. */
  photo: text("photo"),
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
  /** Staff are asked to read and confirm this change. */
  notify: integer("notify", { mode: "boolean" }).notNull().default(false),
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

// ── Playbook: procedures and checklists ───────────────────────────────────

export const SOP_STATUSES = ["active", "draft", "archived"] as const;

/** A standard operating procedure: how a task is done, step by step. */
export const sops = sqliteTable("sops", {
  id: id(),
  title: text("title").notNull(),
  /** e.g. Opening, Closing, Cleaning, Equipment, Food safety, Service. */
  category: text("category").notNull().default(""),
  summary: text("summary").notNull().default(""),
  status: text("status", { enum: SOP_STATUSES }).notNull().default("active"),
  version: integer("version").notNull().default(1),
  ...timestamps,
});

export const sopSteps = sqliteTable("sop_steps", {
  id: id(),
  sopId: text("sop_id")
    .notNull()
    .references(() => sops.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  text: text("text").notNull(),
  /** Optional tip or warning shown under the step. */
  note: text("note").notNull().default(""),
  photo: text("photo"),
  /** Optional countdown for steps that involve waiting, e.g. steeping. */
  timerSeconds: integer("timer_seconds"),
});

export const sopVersions = sqliteTable("sop_versions", {
  id: id(),
  sopId: text("sop_id")
    .notNull()
    .references(() => sops.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  changeNote: text("change_note").notNull().default(""),
  changedBy: text("changed_by").notNull().default(""),
  /** Staff are asked to read and confirm this change. */
  notify: integer("notify", { mode: "boolean" }).notNull().default(false),
  snapshot: text("snapshot", { mode: "json" }).notNull(),
  createdAt: timestamps.createdAt,
});

/** A repeating checklist, e.g. Opening, due on set days within a time window. */
export const checklists = sqliteTable("checklists", {
  id: id(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  days: text("days", { mode: "json" })
    .$type<Weekday[]>()
    .notNull()
    .default(sql`'["mon","tue","wed","thu","fri","sat","sun"]'`),
  /** "HH:MM" local time the checklist should be started / finished by. */
  windowStart: text("window_start"),
  windowEnd: text("window_end"),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const CHECKLIST_ITEM_KINDS = ["check", "temperature", "number", "text"] as const;
export type ChecklistItemKind = (typeof CHECKLIST_ITEM_KINDS)[number];

export const checklistItems = sqliteTable("checklist_items", {
  id: id(),
  checklistId: text("checklist_id")
    .notNull()
    .references(() => checklists.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  label: text("label").notNull(),
  kind: text("kind", { enum: CHECKLIST_ITEM_KINDS }).notNull().default("check"),
  /** For temperature and number items, e.g. °F, ppm, s. */
  unit: text("unit").notNull().default(""),
  min: real("min"),
  max: real("max"),
  required: integer("required", { mode: "boolean" }).notNull().default(true),
  /** Procedure to follow for this item, shown as a link. */
  sopId: text("sop_id").references(() => sops.id, { onDelete: "set null" }),
});

/** One day's run of a checklist. */
export const checklistRuns = sqliteTable(
  "checklist_runs",
  {
    id: id(),
    checklistId: text("checklist_id")
      .notNull()
      .references(() => checklists.id, { onDelete: "cascade" }),
    /** Shop-local date, "YYYY-MM-DD". */
    date: text("date").notNull(),
    startedAt: integer("started_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    completedBy: text("completed_by").notNull().default(""),
  },
  (t) => [uniqueIndex("checklist_runs_day").on(t.checklistId, t.date)],
);

/**
 * What was recorded for one item on one run. Keeps a copy of the item's label
 * and limits so logs stay accurate after the checklist is edited.
 */
export const checklistResults = sqliteTable(
  "checklist_results",
  {
    runId: text("run_id")
      .notNull()
      .references(() => checklistRuns.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    label: text("label").notNull(),
    kind: text("kind", { enum: CHECKLIST_ITEM_KINDS }).notNull(),
    unit: text("unit").notNull().default(""),
    min: real("min"),
    max: real("max"),
    done: integer("done", { mode: "boolean" }).notNull().default(false),
    value: real("value"),
    text: text("text").notNull().default(""),
    /** Corrective action, required when a reading is out of range. */
    note: text("note").notNull().default(""),
    outOfRange: integer("out_of_range", { mode: "boolean" }).notNull().default(false),
    recordedBy: text("recorded_by").notNull().default(""),
    recordedAt: integer("recorded_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [primaryKey({ columns: [t.runId, t.itemId] })],
);

// ── Inventory ─────────────────────────────────────────────────────────────

/** A place stock is kept, counted in shelf order: walk-in, dry storage, bar. */
export const storageAreas = sqliteTable("storage_areas", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * How an item is stocked at a location: whether it's counted, where it
 * lives, its par level, and the unit staff count it in ("carton" = 946 ml).
 */
export const itemStock = sqliteTable(
  "item_stock",
  {
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    locationId: text("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    tracked: integer("tracked", { mode: "boolean" }).notNull().default(true),
    storageAreaId: text("storage_area_id").references(() => storageAreas.id, {
      onDelete: "set null",
    }),
    /** Position within the storage area on the count sheet. */
    shelfOrder: integer("shelf_order").notNull().default(0),
    /** Unit staff count in, e.g. "case", "bag", "carton". */
    countUnit: text("count_unit").notNull(),
    /** How many of the item's base units one count unit holds. */
    countFactor: real("count_factor").notNull().default(1),
    /** Restock to at least this many count units. */
    parLevel: real("par_level"),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.locationId] })],
);

export const inventoryCounts = sqliteTable("inventory_counts", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  /** Shop-local date, "YYYY-MM-DD". */
  date: text("date").notNull(),
  startedAt: integer("started_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  completedBy: text("completed_by").notNull().default(""),
});

export const inventoryCountLines = sqliteTable(
  "inventory_count_lines",
  {
    countId: text("count_id")
      .notNull()
      .references(() => inventoryCounts.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    quantity: real("quantity").notNull(),
    countUnit: text("count_unit").notNull(),
    countFactor: real("count_factor").notNull(),
    /** quantity × countFactor, in the item's base unit. */
    baseQty: real("base_qty").notNull(),
    countedBy: text("counted_by").notNull().default(""),
    countedAt: integer("counted_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [primaryKey({ columns: [t.countId, t.itemId] })],
);

export const WASTE_REASONS = [
  "expired",
  "spoiled",
  "dropped",
  "remade",
  "comp",
  "training",
  "other",
] as const;
export type WasteReason = (typeof WASTE_REASONS)[number];

/** Something thrown out or given away, with its cost at the time. */
export const wasteEntries = sqliteTable("waste_entries", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
  recipeId: text("recipe_id").references(() => recipes.id, { onDelete: "set null" }),
  /** Name at the time, so the log reads correctly if the item is renamed. */
  name: text("name").notNull(),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
  /** For items: the quantity in the item's base unit; reduces on-hand stock. */
  baseQty: real("base_qty"),
  reason: text("reason", { enum: WASTE_REASONS }).notNull(),
  /** Cost of what was wasted, in dollars, if it could be priced. */
  value: real("value"),
  note: text("note").notNull().default(""),
  recordedBy: text("recorded_by").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

// ── Ordering ──────────────────────────────────────────────────────────────

export const PO_STATUSES = ["draft", "sent", "received", "cancelled"] as const;
export type PoStatus = (typeof PO_STATUSES)[number];

export const purchaseOrders = sqliteTable("purchase_orders", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  vendorId: text("vendor_id")
    .notNull()
    .references(() => vendors.id),
  status: text("status", { enum: PO_STATUSES }).notNull().default("draft"),
  /** Shop-local date the order was created for. */
  orderDate: text("order_date").notNull(),
  expectedDate: text("expected_date"),
  note: text("note").notNull().default(""),
  sentAt: integer("sent_at", { mode: "timestamp_ms" }),
  sentBy: text("sent_by").notNull().default(""),
  receivedAt: integer("received_at", { mode: "timestamp_ms" }),
  receivedBy: text("received_by").notNull().default(""),
  ...timestamps,
});

/** One line of an order, with the pack and price copied at order time. */
export const purchaseOrderLines = sqliteTable("purchase_order_lines", {
  id: id(),
  poId: text("po_id")
    .notNull()
    .references(() => purchaseOrders.id, { onDelete: "cascade" }),
  itemId: text("item_id")
    .notNull()
    .references(() => items.id),
  vendorItemId: text("vendor_item_id").references(() => vendorItems.id, {
    onDelete: "set null",
  }),
  itemName: text("item_name").notNull(),
  sku: text("sku").notNull().default(""),
  packDescription: text("pack_description").notNull(),
  /** One pack in the item's base unit. */
  packBaseQty: real("pack_base_qty").notNull(),
  packPrice: real("pack_price").notNull(),
  packsOrdered: real("packs_ordered").notNull().default(0),
  /** Filled in at receiving; null until then. */
  packsReceived: real("packs_received"),
  receivedNote: text("received_note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ── People and sign-in ────────────────────────────────────────────────────

export const ROLES = ["owner", "manager", "lead", "staff", "bookkeeper"] as const;
export type Role = (typeof ROLES)[number];

/**
 * Someone who uses the app. Everyone can have a PIN for quick sign-in on a
 * shared tablet; owners, managers and bookkeepers can also have an email and
 * password for signing in from anywhere.
 */
export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  role: text("role", { enum: ROLES }).notNull().default("staff"),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  pinHash: text("pin_hash"),
  /** Digits in the PIN, so the keypad can sign in as soon as it's complete. */
  pinLength: integer("pin_length"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  /** Wrong PIN or password attempts in a row; locks briefly after too many. */
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  lastSignInAt: integer("last_sign_in_at", { mode: "timestamp_ms" }),
  /** Language this person reads the app in, e.g. "zh-CN". Null = the device's. */
  locale: text("locale"),
  /** Colour theme and text size this person picked. */
  appearance: text("appearance", { mode: "json" }),
  ...timestamps,
});

/** A signed-in browser. Only a hash of the cookie token is stored. */
export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "pin" sessions last a shift; "password" sessions last a month. */
  method: text("method", { enum: ["pin", "password"] }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

// ── Sales (imported from the POS) ─────────────────────────────────────────

/** One uploaded sales export. */
/**
 * A sales channel's export layout (Meituan, Eleme, the POS…): which column
 * holds what, so a re-upload in the same layout imports without questions.
 */
export const salesSources = sqliteTable("sales_sources", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  /** Column headings of the file it was saved from, to recognise the layout. */
  headers: text("headers", { mode: "json" }).$type<string[]>().notNull(),
  /** Which row (0-based) the headings are on; reports often have a title first. */
  headerRow: integer("header_row").notNull().default(0),
  /** Heading names per field: date, item, variant, quantity, netSales. */
  columns: text("columns", { mode: "json" })
    .$type<{ date: string; item: string; variant: string | null; quantity: string; netSales: string | null }>()
    .notNull(),
  ...timestamps,
});

export const salesImports = sqliteTable("sales_imports", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  /** The channel it came from; re-imports only replace that channel's sales. */
  sourceId: text("source_id").references(() => salesSources.id, { onDelete: "set null" }),
  /** First and last sales date in the file, "YYYY-MM-DD". */
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  rowCount: integer("row_count").notNull(),
  netSales: real("net_sales").notNull(),
  importedBy: text("imported_by").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/** Units of one POS item (and size) sold on one day. */
export const salesLines = sqliteTable("sales_lines", {
  id: id(),
  importId: text("import_id")
    .notNull()
    .references(() => salesImports.id, { onDelete: "cascade" }),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  posItem: text("pos_item").notNull(),
  /** The POS's size or variation name, "" if none. */
  posVariant: text("pos_variant").notNull().default(""),
  quantity: real("quantity").notNull(),
  netSales: real("net_sales").notNull(),
});

/**
 * Which recipe and size a POS item means, so sales turn into ingredient
 * usage. Ignored items (gift cards, merch without a recipe) are skipped.
 */
export const posMappings = sqliteTable("pos_mappings", {
  id: id(),
  /** Normalized "item | variant", the match key. */
  posKey: text("pos_key").notNull().unique(),
  posItem: text("pos_item").notNull(),
  posVariant: text("pos_variant").notNull().default(""),
  recipeId: text("recipe_id").references(() => recipes.id, { onDelete: "set null" }),
  variantId: text("variant_id").references(() => recipeVariants.id, { onDelete: "set null" }),
  ignored: integer("ignored", { mode: "boolean" }).notNull().default(false),
});

// ── Equipment and compliance ──────────────────────────────────────────────

export const EQUIPMENT_KINDS = [
  "espresso",
  "grinder",
  "brewer",
  "refrigeration",
  "ice",
  "water",
  "oven",
  "dishwasher",
  "other",
] as const;
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number];

export const equipment = sqliteTable("equipment", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind", { enum: EQUIPMENT_KINDS }).notNull().default("other"),
  make: text("make").notNull().default(""),
  model: text("model").notNull().default(""),
  serialNumber: text("serial_number").notNull().default(""),
  /** "YYYY-MM-DD" */
  purchaseDate: text("purchase_date"),
  warrantyUntil: text("warranty_until"),
  serviceName: text("service_name").notNull().default(""),
  servicePhone: text("service_phone").notNull().default(""),
  serviceEmail: text("service_email").notNull().default(""),
  manualUrl: text("manual_url").notNull().default(""),
  notes: text("notes").notNull().default(""),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

/** Preventive maintenance that repeats, e.g. "Replace burrs every 365 days". */
export const maintenanceTasks = sqliteTable("maintenance_tasks", {
  id: id(),
  equipmentId: text("equipment_id")
    .notNull()
    .references(() => equipment.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  intervalDays: integer("interval_days").notNull(),
  /** "YYYY-MM-DD"; null means never done, so it's due now. */
  lastDoneDate: text("last_done_date"),
  sopId: text("sop_id").references(() => sops.id, { onDelete: "set null" }),
  notes: text("notes").notNull().default(""),
});

export const MAINTENANCE_LOG_KINDS = ["maintenance", "repair", "issue"] as const;
export type MaintenanceLogKind = (typeof MAINTENANCE_LOG_KINDS)[number];

/** Something done to, or reported about, a piece of equipment. */
export const maintenanceLogs = sqliteTable("maintenance_logs", {
  id: id(),
  equipmentId: text("equipment_id")
    .notNull()
    .references(() => equipment.id, { onDelete: "cascade" }),
  taskId: text("task_id").references(() => maintenanceTasks.id, { onDelete: "set null" }),
  kind: text("kind", { enum: MAINTENANCE_LOG_KINDS }).notNull(),
  date: text("date").notNull(),
  description: text("description").notNull(),
  cost: real("cost"),
  /** For reported issues: fixed yet? */
  resolved: integer("resolved", { mode: "boolean" }).notNull().default(true),
  resolvedNote: text("resolved_note").notNull().default(""),
  recordedBy: text("recorded_by").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const COMPLIANCE_KINDS = [
  "license",
  "permit",
  "certificate",
  "insurance",
  "inspection",
  "other",
] as const;
export type ComplianceKind = (typeof COMPLIANCE_KINDS)[number];

/** Anything that expires and must be renewed: permits, licenses, food handler cards. */
export const complianceItems = sqliteTable("compliance_items", {
  id: id(),
  locationId: text("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind", { enum: COMPLIANCE_KINDS }).notNull().default("other"),
  /** Who it belongs to, e.g. a staff member for a food handler card. */
  holder: text("holder").notNull().default(""),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  reference: text("reference").notNull().default(""),
  issuedDate: text("issued_date"),
  expiresDate: text("expires_date"),
  documentUrl: text("document_url").notNull().default(""),
  notes: text("notes").notNull().default(""),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

// ── Training and read receipts ────────────────────────────────────────────

/** Someone confirming they've read a version of a recipe or procedure. */
export const readReceipts = sqliteTable(
  "read_receipts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    docType: text("doc_type", { enum: ["recipe", "sop"] }).notNull(),
    docId: text("doc_id").notNull(),
    version: integer("version").notNull(),
    readAt: integer("read_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [primaryKey({ columns: [t.userId, t.docType, t.docId] })],
);

/** An ordered set of things to learn, e.g. "New barista". */
export const trainingPaths = sqliteTable("training_paths", {
  id: id(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

export const TRAINING_STEP_KINDS = ["sop", "recipe", "task"] as const;
export type TrainingStepKind = (typeof TRAINING_STEP_KINDS)[number];

export const trainingSteps = sqliteTable("training_steps", {
  id: id(),
  pathId: text("path_id")
    .notNull()
    .references(() => trainingPaths.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  kind: text("kind", { enum: TRAINING_STEP_KINDS }).notNull(),
  /** The procedure or recipe to learn; null for a hands-on task. */
  refId: text("ref_id"),
  /** For tasks, what to do; for others, an optional override of the title. */
  title: text("title").notNull().default(""),
  /** A manager watches them do it before the step counts. */
  requiresSignoff: integer("requires_signoff", { mode: "boolean" }).notNull().default(false),
});

export const trainingAssignments = sqliteTable(
  "training_assignments",
  {
    id: id(),
    pathId: text("path_id")
      .notNull()
      .references(() => trainingPaths.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignedBy: text("assigned_by").notNull().default(""),
    assignedAt: integer("assigned_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  },
  (t) => [uniqueIndex("training_assignment_unique").on(t.pathId, t.userId)],
);

/** A trainee's progress on one step. */
export const trainingProgress = sqliteTable(
  "training_progress",
  {
    assignmentId: text("assignment_id")
      .notNull()
      .references(() => trainingAssignments.id, { onDelete: "cascade" }),
    stepId: text("step_id")
      .notNull()
      .references(() => trainingSteps.id, { onDelete: "cascade" }),
    learnedAt: integer("learned_at", { mode: "timestamp_ms" }),
    signedOffAt: integer("signed_off_at", { mode: "timestamp_ms" }),
    signedOffBy: text("signed_off_by").notNull().default(""),
  },
  (t) => [primaryKey({ columns: [t.assignmentId, t.stepId] })],
);

/** Small shop-wide settings, e.g. which setup guide steps were skipped. */
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

export const BRAND_FILE_KINDS = ["logo", "photo", "artwork", "print", "other"] as const;
export type BrandFileKind = (typeof BRAND_FILE_KINDS)[number];

/** Logos, photos and print-ready artwork the shop already has. */
export const brandFiles = sqliteTable("brand_files", {
  id: id(),
  name: text("name").notNull(),
  /** Upload name in data/uploads. */
  file: text("file").notNull(),
  kind: text("kind", { enum: BRAND_FILE_KINDS }).notNull().default("other"),
  notes: text("notes").notNull().default(""),
  ...timestamps,
});

export const DESIGN_KINDS = ["cup", "bag", "napkin", "card", "menu", "promo", "sticker", "label", "sign", "social"] as const;
export type DesignKind = (typeof DESIGN_KINDS)[number];

/** A design made in the brand studio. `data` holds the template's options. */
export const brandDesigns = sqliteTable("brand_designs", {
  id: id(),
  kind: text("kind", { enum: DESIGN_KINDS }).notNull(),
  name: text("name").notNull(),
  data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  ...timestamps,
});

/**
 * One shift on the time clock. A record to corroborate payroll, not payroll
 * itself. Edits keep who changed it and why.
 */
export const timeEntries = sqliteTable("time_entries", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  clockIn: integer("clock_in", { mode: "timestamp_ms" }).notNull(),
  clockOut: integer("clock_out", { mode: "timestamp_ms" }),
  /** Finished breaks, in minutes. */
  breakMinutes: integer("break_minutes").notNull().default(0),
  /** Set while on a break. */
  breakStartedAt: integer("break_started_at", { mode: "timestamp_ms" }),
  note: text("note").notNull().default(""),
  /** Who last changed the times by hand, and why. Empty if never edited. */
  editedBy: text("edited_by").notNull().default(""),
  editNote: text("edit_note").notNull().default(""),
  ...timestamps,
});

export const SEASONS = ["all-year", "spring", "summer", "fall", "winter", "custom"] as const;
export type Season = (typeof SEASONS)[number];

/** A customer-facing menu, e.g. "Winter 2026", live between its dates. */
export const menus = sqliteTable("menus", {
  id: id(),
  name: text("name").notNull(),
  season: text("season", { enum: SEASONS }).notNull().default("all-year"),
  /** Shop-local "YYYY-MM-DD"; empty means no limit. */
  startsOn: text("starts_on"),
  endsOn: text("ends_on"),
  /** Switched on by the owner. A menu with dates is live only between them. */
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  notes: text("notes").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/** A recipe on a menu, with the name customers see (which can differ from the staff name). */
export const menuItems = sqliteTable("menu_items", {
  id: id(),
  menuId: text("menu_id")
    .notNull()
    .references(() => menus.id, { onDelete: "cascade" }),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  /** Name on the board and menu. Empty uses the recipe's name. */
  displayName: text("display_name").notNull().default(""),
  description: text("description").notNull().default(""),
  /** Heading it sits under on the board. Empty uses the recipe's category. */
  section: text("section").notNull().default(""),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  /** Off when it's sold out or the ingredient isn't in. */
  available: integer("available", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const AI_REPORT_KINDS = ["trends", "pulse"] as const;
export type AiReportKind = (typeof AI_REPORT_KINDS)[number];

/**
 * Results from the optional AI helper: trend ideas and pulse checks. Kept
 * apart from the app's own rule-based alerts, which never depend on these.
 */
export const aiReports = sqliteTable("ai_reports", {
  id: id(),
  kind: text("kind", { enum: AI_REPORT_KINDS }).notNull(),
  data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  /** Web pages the research cited, for trend scans. */
  sources: text("sources", { mode: "json" })
    .$type<{ title: string; url: string }[]>()
    .notNull()
    .$defaultFn(() => []),
  model: text("model").notNull().default(""),
  createdBy: text("created_by").notNull().default(""),
  dismissedAt: integer("dismissed_at", { mode: "timestamp_ms" }),
  ...timestamps,
});
