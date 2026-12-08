import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { posMappings, recipes, recipeVariants, salesImports, salesLines, salesSources } from "@/db/schema";

export type ImportRow = {
  id: string;
  filename: string;
  startDate: string;
  endDate: string;
  rowCount: number;
  netSales: number;
  importedBy: string;
  createdAt: number;
  /** The sales channel, e.g. Meituan; null for files imported without one. */
  source: string | null;
};

export type SalesSource = {
  id: string;
  name: string;
  headers: string[];
  headerRow: number;
  columns: { date: string; item: string; variant: string | null; quantity: string; netSales: string | null };
};

/** Saved channel layouts, most recently used first. */
export async function getSalesSources(locationId: string): Promise<SalesSource[]> {
  const rows = await db.select().from(salesSources).where(eq(salesSources.locationId, locationId)).orderBy(desc(salesSources.updatedAt));
  return rows.map((r) => ({ id: r.id, name: r.name, headers: r.headers, headerRow: r.headerRow, columns: r.columns }));
}

export async function getImports(locationId: string): Promise<ImportRow[]> {
  const rows = await db
    .select({
      id: salesImports.id,
      filename: salesImports.filename,
      startDate: salesImports.startDate,
      endDate: salesImports.endDate,
      rowCount: salesImports.rowCount,
      netSales: salesImports.netSales,
      importedBy: salesImports.importedBy,
      createdAt: salesImports.createdAt,
      source: salesSources.name,
    })
    .from(salesImports)
    .leftJoin(salesSources, eq(salesSources.id, salesImports.sourceId))
    .where(eq(salesImports.locationId, locationId))
    .orderBy(desc(salesImports.createdAt));
  return rows.map((r) => ({
    source: r.source,
    id: r.id,
    filename: r.filename,
    startDate: r.startDate,
    endDate: r.endDate,
    rowCount: r.rowCount,
    netSales: r.netSales,
    importedBy: r.importedBy,
    createdAt: r.createdAt.getTime(),
  }));
}

export type MappingRow = {
  id: string;
  posKey: string;
  posItem: string;
  posVariant: string;
  recipeId: string | null;
  recipeName: string | null;
  variantId: string | null;
  variantName: string | null;
  ignored: boolean;
  /** Whether sales of this item turn into ingredient usage. */
  complete: boolean;
  unitsSold: number;
  netSales: number;
};

/** Every POS item seen in sales, with what it's matched to and how much sold. */
export async function getMappings(locationId: string): Promise<MappingRow[]> {
  const [maps, variantCounts, totals] = await Promise.all([
    db
      .select({
        id: posMappings.id,
        posKey: posMappings.posKey,
        posItem: posMappings.posItem,
        posVariant: posMappings.posVariant,
        recipeId: posMappings.recipeId,
        recipeName: recipes.name,
        variantId: posMappings.variantId,
        variantName: recipeVariants.name,
        ignored: posMappings.ignored,
      })
      .from(posMappings)
      .leftJoin(recipes, eq(recipes.id, posMappings.recipeId))
      .leftJoin(recipeVariants, eq(recipeVariants.id, posMappings.variantId))
      .orderBy(asc(posMappings.posItem), asc(posMappings.posVariant)),
    db
      .select({ recipeId: recipeVariants.recipeId, n: sql<number>`count(*)` })
      .from(recipeVariants)
      .groupBy(recipeVariants.recipeId),
    db
      .select({
        item: salesLines.posItem,
        variant: salesLines.posVariant,
        qty: sql<number>`sum(${salesLines.quantity})`,
        net: sql<number>`sum(${salesLines.netSales})`,
      })
      .from(salesLines)
      .where(eq(salesLines.locationId, locationId))
      .groupBy(sql`lower(${salesLines.posItem})`, sql`lower(${salesLines.posVariant})`),
  ]);
  const sizes = new Map(variantCounts.map((v) => [v.recipeId, v.n]));
  const totalBy = new Map(
    totals.map((t) => [`${t.item.trim().toLowerCase().replace(/\s+/g, " ")} | ${t.variant.trim().toLowerCase().replace(/\s+/g, " ")}`, t]),
  );
  return maps.map((m) => {
    const t = totalBy.get(m.posKey);
    return {
      ...m,
      complete:
        m.ignored || (!!m.recipeId && (!!m.variantId || (sizes.get(m.recipeId) ?? 0) <= 1)),
      unitsSold: t?.qty ?? 0,
      netSales: t?.net ?? 0,
    };
  });
}

export type SaleLine = {
  date: string;
  posKey: string;
  posItem: string;
  posVariant: string;
  quantity: number;
  netSales: number;
};

export async function getSalesLines(locationId: string, from: string, to: string): Promise<SaleLine[]> {
  const rows = await db
    .select()
    .from(salesLines)
    .where(and(eq(salesLines.locationId, locationId), gte(salesLines.date, from), lte(salesLines.date, to)));
  const n = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return rows.map((r) => ({
    date: r.date,
    posKey: `${n(r.posItem)} | ${n(r.posVariant)}`,
    posItem: r.posItem,
    posVariant: r.posVariant,
    quantity: r.quantity,
    netSales: r.netSales,
  }));
}

export type RecipeChoice = { id: string; name: string; variants: { id: string; name: string }[] };

/** Recipes that can be sold (not batch prep), with their sizes, for matching. */
export async function getRecipeChoices(): Promise<RecipeChoice[]> {
  const [rows, variants] = await Promise.all([
    db
      .select({ id: recipes.id, name: recipes.name, type: recipes.type, status: recipes.status })
      .from(recipes)
      .orderBy(asc(recipes.name)),
    db
      .select({ id: recipeVariants.id, recipeId: recipeVariants.recipeId, name: recipeVariants.name })
      .from(recipeVariants)
      .orderBy(asc(recipeVariants.sortOrder)),
  ]);
  return rows
    .filter((r) => r.type !== "batch" && r.status !== "archived")
    .map((r) => ({
      id: r.id,
      name: r.name,
      variants: variants.filter((v) => v.recipeId === r.id).map(({ id, name }) => ({ id, name })),
    }));
}
