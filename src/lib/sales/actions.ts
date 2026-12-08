"use server";

import { and, eq, gte, inArray, isNull, lte, notExists } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { posMappings, recipes, recipeVariants, salesImports, salesLines, salesSources } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { posKey } from "@/core/sales/csv";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const saleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  item: z.string().trim().min(1).max(200),
  variant: z.string().trim().max(100),
  quantity: z.number().finite(),
  netSales: z.number().finite(),
});

const heading = z.string().trim().min(1).max(120);
const sourceSchema = z.object({
  /** The saved channel this file matched, if any. */
  id: z.uuid().nullable(),
  name: z.string().trim().min(1, "Name the sales channel, e.g. DoorDash").max(60),
  /** Save (or update) the layout so the next file imports without questions. */
  remember: z.boolean(),
  headers: z.array(z.string().max(120)).max(200),
  headerRow: z.number().int().min(0).max(100),
  columns: z.object({
    date: heading,
    item: heading,
    variant: heading.nullable(),
    quantity: heading,
    netSales: heading.nullable(),
  }),
});

const importSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  sales: z.array(saleSchema).min(1, "No sales found in the file").max(50_000, "That file is too big; split it by month"),
  replaceOverlap: z.boolean(),
  source: sourceSchema.nullable().default(null),
});

/** Compares names ignoring case, spaces and punctuation; keeps letters in any script (拿铁, Latte). */
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Best guess at which recipe and size a POS item is: an exact name match,
 * and a size whose name matches or starts with the POS variation.
 */
function autoMatch(
  item: string,
  variant: string,
  recipeList: { id: string; name: string; variants: { id: string; name: string }[] }[],
) {
  const recipe = recipeList.find((r) => norm(r.name) === norm(item));
  if (!recipe) return { recipeId: null, variantId: null };
  if (recipe.variants.length === 1) return { recipeId: recipe.id, variantId: recipe.variants[0].id };
  const v = norm(variant);
  if (!v) return { recipeId: recipe.id, variantId: null };
  const exact = recipe.variants.find((x) => norm(x.name) === v);
  if (exact) return { recipeId: recipe.id, variantId: exact.id };
  const prefixed = recipe.variants.filter((x) => norm(x.name).startsWith(v));
  return { recipeId: recipe.id, variantId: prefixed.length === 1 ? prefixed[0].id : null };
}

export async function importSales(raw: unknown): Promise<ActionResult<{ importId: string; newItems: number }>> {
  const user = await getCurrentUser();
  if (!user.can.importSales) return { ok: false, error: "You don't have permission to import sales." };
  const parsed = importSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the file." };
  const { filename, sales, replaceOverlap, source } = parsed.data;
  const loc = await getMainLocation();

  const dates = sales.map((s) => s.date).sort();
  const startDate = dates[0];
  const endDate = dates.at(-1)!;

  const [recipeRows, variantRows, existingMaps] = await Promise.all([
    db.select({ id: recipes.id, name: recipes.name }).from(recipes),
    db.select({ id: recipeVariants.id, recipeId: recipeVariants.recipeId, name: recipeVariants.name }).from(recipeVariants),
    db.select({ posKey: posMappings.posKey }).from(posMappings),
  ]);
  const recipeList = recipeRows.map((r) => ({
    ...r,
    variants: variantRows.filter((v) => v.recipeId === r.id),
  }));
  const known = new Set(existingMaps.map((m) => m.posKey));
  const newKeys = new Map<string, { item: string; variant: string }>();
  for (const s of sales) {
    const key = posKey(s.item, s.variant);
    if (!known.has(key) && !newKeys.has(key)) newKeys.set(key, { item: s.item, variant: s.variant });
  }

  const importId = await db.transaction(async (tx) => {
    // Save the channel's layout first, so the import can point at it.
    let sourceId: string | null = null;
    if (source) {
      const existing = source.id
        ? await tx.query.salesSources.findFirst({ where: and(eq(salesSources.id, source.id), eq(salesSources.locationId, loc.id)) })
        : await tx.query.salesSources.findFirst({ where: and(eq(salesSources.name, source.name), eq(salesSources.locationId, loc.id)) });
      const layout = { name: source.name, headers: source.headers, headerRow: source.headerRow, columns: source.columns };
      if (existing) {
        sourceId = existing.id;
        if (source.remember) await tx.update(salesSources).set({ ...layout, updatedAt: new Date() }).where(eq(salesSources.id, existing.id));
      } else if (source.remember) {
        const [row] = await tx.insert(salesSources).values({ ...layout, locationId: loc.id }).returning({ id: salesSources.id });
        sourceId = row.id;
      }
    }

    if (replaceOverlap) {
      // Only this channel's earlier sales: a Meituan file mustn't wipe the same week from Eleme.
      const sameChannel = tx
        .select({ id: salesImports.id })
        .from(salesImports)
        .where(and(eq(salesImports.locationId, loc.id), sourceId ? eq(salesImports.sourceId, sourceId) : isNull(salesImports.sourceId)));
      await tx
        .delete(salesLines)
        .where(
          and(
            eq(salesLines.locationId, loc.id),
            gte(salesLines.date, startDate),
            lte(salesLines.date, endDate),
            inArray(salesLines.importId, sameChannel),
          ),
        );
      // Drop earlier imports that no longer have any lines.
      await tx
        .delete(salesImports)
        .where(
          and(
            eq(salesImports.locationId, loc.id),
            notExists(tx.select().from(salesLines).where(eq(salesLines.importId, salesImports.id))),
          ),
        );
    }
    const [imp] = await tx
      .insert(salesImports)
      .values({
        locationId: loc.id,
        filename,
        sourceId,
        startDate,
        endDate,
        rowCount: sales.length,
        netSales: sales.reduce((s, r) => s + r.netSales, 0),
        importedBy: user.name,
      })
      .returning({ id: salesImports.id });
    for (let i = 0; i < sales.length; i += 500) {
      await tx.insert(salesLines).values(
        sales.slice(i, i + 500).map((s) => ({
          importId: imp.id,
          locationId: loc.id,
          date: s.date,
          posItem: s.item,
          posVariant: s.variant,
          quantity: s.quantity,
          netSales: s.netSales,
        })),
      );
    }
    if (newKeys.size) {
      await tx.insert(posMappings).values(
        [...newKeys].map(([key, v]) => ({
          posKey: key,
          posItem: v.item,
          posVariant: v.variant,
          ...autoMatch(v.item, v.variant, recipeList),
        })),
      );
    }
    return imp.id;
  });

  refresh();
  return { ok: true, data: { importId, newItems: newKeys.size } };
}

export async function deleteImport(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.importSales) return { ok: false, error: "You don't have permission to delete imports." };
  await db.delete(salesImports).where(eq(salesImports.id, id));
  refresh();
  return { ok: true, data: null };
}

const mappingSchema = z.object({
  id: z.uuid(),
  recipeId: z.uuid().nullable(),
  variantId: z.uuid().nullable(),
  ignored: z.boolean(),
});

export async function saveMapping(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.mapMenu) return { ok: false, error: "Only a manager can match menu items." };
  const parsed = mappingSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check the selection." };
  const m = parsed.data;
  if (m.variantId && m.recipeId) {
    const v = await db
      .select({ id: recipeVariants.id })
      .from(recipeVariants)
      .where(and(eq(recipeVariants.id, m.variantId), eq(recipeVariants.recipeId, m.recipeId)));
    if (!v.length) return { ok: false, error: "That size isn't part of the recipe." };
  }
  await db
    .update(posMappings)
    .set({
      recipeId: m.ignored ? null : m.recipeId,
      variantId: m.ignored || !m.recipeId ? null : m.variantId,
      ignored: m.ignored,
    })
    .where(eq(posMappings.id, m.id));
  refresh();
  return { ok: true, data: null };
}

/** Re-runs automatic matching for items that aren't matched yet. */
export async function autoMatchUnmapped(): Promise<ActionResult<{ matched: number }>> {
  const user = await getCurrentUser();
  if (!user.can.mapMenu) return { ok: false, error: "Only a manager can match menu items." };
  const [maps, recipeRows, variantRows] = await Promise.all([
    db.select().from(posMappings).where(eq(posMappings.ignored, false)),
    db.select({ id: recipes.id, name: recipes.name }).from(recipes),
    db.select({ id: recipeVariants.id, recipeId: recipeVariants.recipeId, name: recipeVariants.name }).from(recipeVariants),
  ]);
  const recipeList = recipeRows.map((r) => ({ ...r, variants: variantRows.filter((v) => v.recipeId === r.id) }));
  let matched = 0;
  const todo = maps.filter((m) => !m.recipeId || !m.variantId);
  for (const m of todo) {
    const guess = autoMatch(m.posItem, m.posVariant, recipeList);
    const recipeId = m.recipeId ?? guess.recipeId;
    const variantId = m.variantId ?? (recipeId === guess.recipeId ? guess.variantId : null);
    if (recipeId !== m.recipeId || variantId !== m.variantId) {
      await db.update(posMappings).set({ recipeId, variantId }).where(eq(posMappings.id, m.id));
      matched++;
    }
  }
  refresh();
  return { ok: true, data: { matched } };
}

/** Forgets a channel's saved layout. Its past imports stay. */
export async function deleteSalesSource(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.importSales) return { ok: false, error: "You don't have permission to import sales." };
  const loc = await getMainLocation();
  await db.delete(salesSources).where(and(eq(salesSources.id, id), eq(salesSources.locationId, loc.id)));
  refresh();
  return { ok: true, data: null };
}
