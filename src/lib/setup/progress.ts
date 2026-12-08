import { and, count, eq, isNotNull, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  appSettings,
  checklists,
  complianceItems,
  equipment,
  inventoryCounts,
  itemStock,
  recipes,
  salesImports,
  users,
  vendorItems,
  vendors,
} from "@/db/schema";
import { getFeatures } from "@/lib/feature-settings";
import { MODES, type FeatureId } from "@/core/features";
import { fill, type T } from "@/i18n/translate";

export type SetupStepId =
  | "mode"
  | "shop"
  | "team"
  | "recipes"
  | "checklists"
  | "vendors"
  | "orderDays"
  | "stock"
  | "equipment"
  | "sales";

export type SetupLink = { href: string; label: string; primary?: boolean };

export type SetupStep = {
  id: SetupStepId;
  title: string;
  why: string;
  optional: boolean;
  links: SetupLink[];
  /** Set from real data, e.g. "3 recipes". */
  detail: string;
  status: "done" | "skipped" | "todo";
};

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, key) });
  return (row?.value as T | undefined) ?? fallback;
}

export async function setSetting(key: string, value: unknown) {
  await db
    .insert(appSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
}

export const getSkippedSteps = () => getSetting<SetupStepId[]>("setup.skipped", []);
export const getGuideHidden = () => getSetting<boolean>("setup.hidden", false);
export const getShopConfirmed = () => getSetting<boolean>("setup.shopConfirmed", false);

const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

/** Every setup step with its status, worked out from what's actually in the app. */
export async function getSetupSteps(t: T = (s, v) => fill(s, v)): Promise<SetupStep[]> {
  const [
    skipped,
    shopConfirmed,
    people,
    recipeCount,
    checklistCount,
    vendorCount,
    pricedItems,
    vendorsWithDays,
    pars,
    counts,
    equipmentCount,
    complianceCount,
    imports,
    features,
  ] = await Promise.all([
    getSkippedSteps(),
    getShopConfirmed(),
    n(db.select({ n: count() }).from(users).where(eq(users.active, true))),
    n(db.select({ n: count() }).from(recipes).where(ne(recipes.status, "archived"))),
    n(db.select({ n: count() }).from(checklists).where(eq(checklists.archived, false))),
    n(db.select({ n: count() }).from(vendors).where(eq(vendors.archived, false))),
    n(db.select({ n: count() }).from(vendorItems)),
    n(db.select({ n: count() }).from(vendors).where(and(eq(vendors.archived, false), ne(vendors.orderDays, [])))),
    n(db.select({ n: count() }).from(itemStock).where(isNotNull(itemStock.parLevel))),
    n(db.select({ n: count() }).from(inventoryCounts).where(isNotNull(inventoryCounts.completedAt))),
    n(db.select({ n: count() }).from(equipment).where(eq(equipment.archived, false))),
    n(db.select({ n: count() }).from(complianceItems).where(eq(complianceItems.archived, false))),
    n(db.select({ n: count() }).from(salesImports)),
    getFeatures(),
  ]);

  const howMany = (k: number, one: string, many: string) => t(k === 1 ? one : many, { n: k });
  const steps: (Omit<SetupStep, "status"> & { needs?: FeatureId[] })[] = [
    {
      id: "mode",
      title: t("Choose how much of the app you'll use"),
      why: t("Start with just recipes and checklists, or switch on everything. Features you leave off stay out of the way, and you can change this any time."),
      optional: false,
      links: [{ href: "/settings/features", label: t("Choose features"), primary: true }],
      detail: !features.chosen ? "" : t(features.mode === "custom" ? "Custom" : features.mode === "gradual" ? "Step by step" : MODES[features.mode].label),
    },
    {
      id: "shop",
      title: t("Check your shop's name and timezone"),
      why: t("The timezone decides when checklists are late and when order cutoffs pass."),
      optional: false,
      links: [{ href: "/settings", label: t("Shop settings"), primary: true }],
      detail: shopConfirmed ? t("Confirmed") : "",
    },
    {
      id: "team",
      title: t("Add your team"),
      why: t("Everyone gets their own PIN, so checklists, counts and deliveries show who did them. Roles keep costs and editing to managers."),
      optional: false,
      links: [{ href: "/settings/team", label: t("Add people"), primary: true }],
      detail: howMany(people, "{n} person", "{n} people"),
    },
    {
      id: "recipes",
      title: t("Add your recipes"),
      why: t("Recipes are the heart of the app: staff make drinks from them, and costing, allergens and stock all build on them. Start from the library and adjust."),
      optional: false,
      links: [
        { href: "/start/recipes", label: t("Pick from the starter library"), primary: true },
        { href: "/start/recipes/import", label: t("Import a spreadsheet") },
        { href: "/recipes/new", label: t("Write one from scratch") },
      ],
      detail: howMany(recipeCount, "{n} recipe", "{n} recipes"),
    },
    {
      id: "checklists",
      needs: ["checklists"],
      title: t("Set up opening and closing checklists"),
      why: t("Checklists replace the paper on the wall, record fridge temperatures for the inspector, and flag anything late."),
      optional: false,
      links: [
        { href: "/start/checklists", label: t("Add starter checklists"), primary: true },
        { href: "/start/checklists#procedures", label: t("Add starter procedures") },
        { href: "/playbook/checklists/new", label: t("Write your own") },
      ],
      detail: howMany(checklistCount, "{n} checklist", "{n} checklists"),
    },
    {
      id: "vendors",
      needs: ["vendors", "inventory"],
      title: t("Add vendors and their prices"),
      why: t("Prices let the app cost every recipe and price waste. Add each supplier, then the packs and prices you buy from them."),
      optional: false,
      links: [
        { href: "/stock/vendors/new", label: t("Add a vendor"), primary: true },
        { href: "/stock/items", label: t("Add prices to items") },
      ],
      detail: `${howMany(vendorCount, "{n} vendor", "{n} vendors")} · ${howMany(pricedItems, "{n} price", "{n} prices")}`,
    },
    {
      id: "orderDays",
      needs: ["inventory"],
      title: t("Set each vendor's order days"),
      why: t("With order days and cutoff times, Today reminds you who to order from and when."),
      optional: false,
      links: [{ href: "/stock/vendors", label: t("Edit vendors"), primary: true }],
      detail: t("{done} of {total} set", { done: vendorsWithDays, total: vendorCount }),
    },
    {
      id: "stock",
      needs: ["inventory"],
      title: t("Set par levels and do a first count"),
      why: t("Par levels say how much you want on hand. A first count gives the app a starting point, so it can suggest orders."),
      optional: false,
      links: [
        { href: "/stock/inventory/setup", label: t("Set pars"), primary: true },
        { href: "/stock/inventory", label: t("Start a count") },
      ],
      detail: `${howMany(pars, "{n} par", "{n} pars")} · ${howMany(counts, "{n} count", "{n} counts")}`,
    },
    {
      id: "equipment",
      needs: ["upkeep"],
      title: t("Add equipment and permits"),
      why: t("Get reminded about maintenance, warranties and renewals before they become a problem."),
      optional: true,
      links: [
        { href: "/playbook/equipment/new", label: t("Add equipment"), primary: true },
        { href: "/playbook/compliance", label: t("Add permits") },
      ],
      detail: `${howMany(equipmentCount, "{n} machine", "{n} machines")} · ${howMany(complianceCount, "{n} record", "{n} records")}`,
    },
    {
      id: "sales",
      needs: ["sales"],
      title: t("Import sales from your POS"),
      why: t("Unlocks food cost %, top sellers and the variance report, and lets stock go down as you sell."),
      optional: true,
      links: [{ href: "/plan/sales", label: t("Import sales"), primary: true }],
      detail: howMany(imports, "{n} import", "{n} imports"),
    },
  ];

  const done: Record<SetupStepId, boolean> = {
    mode: features.chosen,
    shop: shopConfirmed,
    team: people > 1,
    recipes: recipeCount >= 3,
    checklists: checklistCount >= 1,
    vendors: vendorCount >= 1 && pricedItems >= 1,
    orderDays: vendorsWithDays >= 1,
    stock: pars >= 1 && counts >= 1,
    equipment: equipmentCount >= 1 || complianceCount >= 1,
    sales: imports >= 1,
  };

  return steps
    .filter((s) => !s.needs || s.needs.some((f) => features.on[f]))
    .map((s) => ({
      id: s.id,
      title: s.title,
      why: s.why,
      optional: s.optional,
      links: s.links,
      detail: s.detail,
      status: done[s.id] ? "done" : skipped.includes(s.id) ? "skipped" : "todo",
    }));
}
