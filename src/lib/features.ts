/**
 * Optional parts of the app. Recipes and bar mode are always on; everything
 * else can be switched off so a shop only sees what it actually uses.
 * Turning a feature off hides it; nothing is deleted.
 */

export const FEATURE_IDS = [
  "checklists",
  "procedures",
  "training",
  "upkeep",
  "vendors",
  "inventory",
  "sales",
  "brand",
] as const;
export type FeatureId = (typeof FEATURE_IDS)[number];

export const FEATURES: Record<FeatureId, { label: string; description: string; where: string }> = {
  checklists: {
    label: "Daily checklists & logs",
    description: "Opening, closing and cleaning lists, fridge temperatures and food safety logs.",
    where: "Playbook → Today, Checklists, Logs",
  },
  procedures: {
    label: "Procedures (SOPs)",
    description: "Step-by-step how-tos with photos, versions and read receipts.",
    where: "Playbook → Procedures",
  },
  training: {
    label: "Training",
    description: "Training paths for new hires, sign-offs and a skills matrix.",
    where: "Playbook → Training",
  },
  upkeep: {
    label: "Equipment & permits",
    description: "Maintenance schedules, warranties, and renewal reminders for permits and licences.",
    where: "Playbook → Equipment, Compliance",
  },
  vendors: {
    label: "Vendors & recipe costs",
    description: "Supplier contacts and prices, so every recipe shows its cost and margin.",
    where: "Stock → Items, Vendors",
  },
  inventory: {
    label: "Inventory & ordering",
    description: "Stock counts, par levels, suggested orders, deliveries and waste.",
    where: "Stock → Inventory, Orders, Waste",
  },
  sales: {
    label: "Sales & reports",
    description: "Import POS sales for food cost %, top sellers and stock variance.",
    where: "Plan",
  },
  brand: {
    label: "Brand studio",
    description: "Logo, colours and designs for cups, bags, cards, menus and signs.",
    where: "Brand",
  },
};

export const MODE_IDS = ["essentials", "operations", "everything"] as const;
export type ModeId = (typeof MODE_IDS)[number];

export const MODES: Record<ModeId, { label: string; tagline: string; forWho: string; features: FeatureId[] }> = {
  essentials: {
    label: "Essentials",
    tagline: "Recipes and daily checklists",
    forWho:
      "You already have your own systems and want one place for recipes, bar mode and the daily checklists.",
    features: ["checklists"],
  },
  operations: {
    label: "Operations",
    tagline: "Run the shop day to day",
    forWho: "Add procedures, training, equipment, vendors, costing, inventory and ordering.",
    features: ["checklists", "procedures", "training", "upkeep", "vendors", "inventory"],
  },
  everything: {
    label: "Everything",
    tagline: "The whole toolkit",
    forWho: "Also bring in POS sales for food cost and variance reports, and design your brand.",
    features: [...FEATURE_IDS],
  },
};

/** The mode whose features match exactly, or "custom". */
export function modeOf(enabled: readonly FeatureId[]): ModeId | "custom" {
  const set = new Set(enabled);
  for (const id of MODE_IDS) {
    const f = MODES[id].features;
    if (f.length === set.size && f.every((x) => set.has(x))) return id;
  }
  return "custom";
}

/** Keeps only known features, in their standard order. */
export function cleanFeatures(raw: unknown): FeatureId[] {
  const list = Array.isArray(raw) ? raw : [];
  return FEATURE_IDS.filter((f) => list.includes(f));
}

export type FeatureSet = Record<FeatureId, boolean>;

export function toSet(enabled: readonly FeatureId[]): FeatureSet {
  return Object.fromEntries(FEATURE_IDS.map((f) => [f, enabled.includes(f)])) as FeatureSet;
}

/** The features that unlock a path (any one is enough), or null if it's always available. */
export function featuresForPath(path: string): FeatureId[] | null {
  const rules: [RegExp, FeatureId[]][] = [
    [/^\/playbook\/?$/, ["checklists"]],
    [/^\/playbook\/(checklists|logs|runs)(\/|$)/, ["checklists"]],
    [/^\/playbook\/procedures(\/|$)/, ["procedures"]],
    [/^\/playbook\/training(\/|$)/, ["training"]],
    [/^\/playbook\/(equipment|compliance)(\/|$)/, ["upkeep"]],
    // Orders are placed per vendor, so inventory needs the vendor list too.
    [/^\/stock\/(vendors|items)(\/|$)/, ["vendors", "inventory"]],
    [/^\/stock\/(inventory|orders|waste)(\/|$)/, ["inventory"]],
    [/^\/plan(\/|$)/, ["sales"]],
    [/^\/brand(\/|$)/, ["brand"]],
  ];
  return rules.find(([re]) => re.test(path))?.[1] ?? null;
}

export function pathAllowed(path: string, on: FeatureSet) {
  const need = featuresForPath(path);
  return !need || need.some((f) => on[f]);
}

export const playbookVisible = (f: FeatureSet) => f.checklists || f.procedures || f.training || f.upkeep;
export const stockVisible = (f: FeatureSet) => f.vendors || f.inventory;
