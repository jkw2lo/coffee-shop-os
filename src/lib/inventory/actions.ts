"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  customUnits,
  inventoryCountLines,
  inventoryCounts,
  items,
  itemStock,
  recipes,
  storageAreas,
  vendorItems,
  vendors,
  WASTE_REASONS,
  wasteEntries,
} from "@/db/schema";
import { itemUnitCost } from "@/core/costing";
import { shopNow } from "@/core/playbook/time";
import { getRecipeCost } from "@/lib/recipes/costs";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { convert, customUnitMap } from "@/core/units";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const NO_PERMISSION = { ok: false as const, error: "You don't have permission to change stock settings." };
const NO_COUNT = { ok: false as const, error: "You don't have permission to count inventory." };

// ── Counts ────────────────────────────────────────────────────────────────

/** Continues the open count, or starts a new one dated today. */
export async function startCount(): Promise<ActionResult<{ countId: string }>> {
  if (!(await getCurrentUser()).can.countInventory) return NO_COUNT;
  const loc = await getMainLocation();
  const open = await db.query.inventoryCounts.findFirst({
    where: and(eq(inventoryCounts.locationId, loc.id), isNull(inventoryCounts.completedAt)),
  });
  if (open) return { ok: true, data: { countId: open.id } };
  const [row] = await db
    .insert(inventoryCounts)
    .values({ locationId: loc.id, date: shopNow(loc.timezone).date })
    .returning({ id: inventoryCounts.id });
  refresh();
  return { ok: true, data: { countId: row.id } };
}

const countLineSchema = z.object({
  countId: z.uuid(),
  itemId: z.uuid(),
  quantity: z.number().nonnegative().finite().nullable(),
});

/** Saves one item's count as it's entered; null clears it. */
export async function recordCount(raw: unknown): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.countInventory) return NO_COUNT;
  const parsed = countLineSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Enter a number of zero or more." };
  const { countId, itemId, quantity } = parsed.data;
  const count = await db.query.inventoryCounts.findFirst({ where: eq(inventoryCounts.id, countId) });
  if (!count) return { ok: false, error: "This count no longer exists." };
  if (count.completedAt) return { ok: false, error: "This count is already finished." };

  if (quantity === null) {
    await db
      .delete(inventoryCountLines)
      .where(and(eq(inventoryCountLines.countId, countId), eq(inventoryCountLines.itemId, itemId)));
  } else {
    const item = await db.query.items.findFirst({ where: eq(items.id, itemId) });
    if (!item) return { ok: false, error: "That item no longer exists." };
    const s = await db.query.itemStock.findFirst({
      where: and(eq(itemStock.itemId, itemId), eq(itemStock.locationId, count.locationId)),
    });
    const countUnit = s?.countUnit ?? item.unit;
    const countFactor = s?.countFactor ?? 1;
    const row = {
      countId,
      itemId,
      quantity,
      countUnit,
      countFactor,
      baseQty: quantity * countFactor,
      countedBy: user.name,
      countedAt: new Date(),
    };
    await db
      .insert(inventoryCountLines)
      .values(row)
      .onConflictDoUpdate({
        target: [inventoryCountLines.countId, inventoryCountLines.itemId],
        set: row,
      });
  }
  refresh();
  return { ok: true, data: null };
}

export async function completeCount(countId: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.countInventory) return NO_COUNT;
  const name = user.name;
  const line = await db.query.inventoryCountLines.findFirst({
    where: eq(inventoryCountLines.countId, countId),
  });
  if (!line) return { ok: false, error: "Count at least one item first." };
  await db
    .update(inventoryCounts)
    .set({ completedAt: new Date(), completedBy: name })
    .where(and(eq(inventoryCounts.id, countId), isNull(inventoryCounts.completedAt)));
  refresh();
  return { ok: true, data: null };
}

export async function discardCount(countId: string): Promise<ActionResult<null>> {
  if (!(await getCurrentUser()).can.countInventory) return NO_COUNT;
  const count = await db.query.inventoryCounts.findFirst({ where: eq(inventoryCounts.id, countId) });
  if (!count || count.completedAt) return { ok: false, error: "Only an unfinished count can be discarded." };
  await db.delete(inventoryCounts).where(eq(inventoryCounts.id, countId));
  refresh();
  return { ok: true, data: null };
}

// ── Stock settings ────────────────────────────────────────────────────────

const stockSettingsSchema = z.object({
  itemId: z.uuid(),
  tracked: z.boolean(),
  storageAreaId: z.uuid().nullable(),
  shelfOrder: z.number().int().min(0).max(10_000),
  countUnit: z.string().trim().min(1, "Name the count unit").max(30),
  countFactor: z.number().positive("Count unit size must be more than zero").finite(),
  parLevel: z.number().nonnegative().finite().nullable(),
});

export async function saveStockSettings(raw: unknown): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = stockSettingsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the settings." };
  const loc = await getMainLocation();
  const row = { ...parsed.data, locationId: loc.id };
  await db
    .insert(itemStock)
    .values(row)
    .onConflictDoUpdate({ target: [itemStock.itemId, itemStock.locationId], set: row });
  refresh();
  return { ok: true, data: null };
}

export async function saveStorageArea(raw: unknown): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = z
    .object({ id: z.uuid().optional(), name: z.string().trim().min(1, "Name the area").max(60) })
    .safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the name." };
  const loc = await getMainLocation();
  if (parsed.data.id) {
    await db
      .update(storageAreas)
      .set({ name: parsed.data.name })
      .where(eq(storageAreas.id, parsed.data.id));
  } else {
    const n = (await db.select().from(storageAreas).where(eq(storageAreas.locationId, loc.id))).length;
    await db.insert(storageAreas).values({ locationId: loc.id, name: parsed.data.name, sortOrder: n });
  }
  refresh();
  return { ok: true, data: null };
}

/** Moves a storage area earlier or later in the count walk. */
export async function moveStorageArea(id: string, delta: -1 | 1): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const loc = await getMainLocation();
  const areas = (await db.select().from(storageAreas).where(eq(storageAreas.locationId, loc.id))).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
  const i = areas.findIndex((a) => a.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= areas.length) return { ok: true, data: null };
  [areas[i], areas[j]] = [areas[j], areas[i]];
  await db.transaction(async (tx) => {
    for (const [order, a] of areas.entries()) {
      await tx.update(storageAreas).set({ sortOrder: order }).where(eq(storageAreas.id, a.id));
    }
  });
  refresh();
  return { ok: true, data: null };
}

export async function deleteStorageArea(id: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  await db.delete(storageAreas).where(eq(storageAreas.id, id));
  refresh();
  return { ok: true, data: null };
}

// ── Waste ─────────────────────────────────────────────────────────────────

const wasteSchema = z
  .object({
    itemId: z.uuid().nullable(),
    recipeId: z.uuid().nullable(),
    quantity: z.number().positive("Enter how much").finite(),
    unit: z.string().trim().min(1).max(30),
    reason: z.enum(WASTE_REASONS),
    note: z.string().trim().max(500),
  })
  .refine((w) => (w.itemId === null) !== (w.recipeId === null), {
    message: "Pick an item or a recipe",
  });

export async function logWaste(raw: unknown): Promise<ActionResult<{ value: number | null }>> {
  const user = await getCurrentUser();
  if (!user.can.logWaste) return { ok: false, error: "You don't have permission to log waste." };
  const parsed = wasteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the entry." };
  const w = parsed.data;
  const loc = await getMainLocation();
  const by = user.name;
  const date = shopNow(loc.timezone).date;

  let name: string;
  let baseQty: number | null = null;
  let value: number | null = null;

  if (w.itemId) {
    const item = await db.query.items.findFirst({ where: eq(items.id, w.itemId) });
    if (!item) return { ok: false, error: "That item no longer exists." };
    name = item.name;
    const units = customUnitMap(await db.select().from(customUnits));
    let converted = convert(w.quantity, w.unit, item.unit, units);
    if (converted === null) {
      // Allow logging in the item's count unit, e.g. "2 cartons".
      const s = await db.query.itemStock.findFirst({
        where: and(eq(itemStock.itemId, item.id), eq(itemStock.locationId, loc.id)),
      });
      if (s && s.countUnit.toLowerCase() === w.unit.toLowerCase()) converted = w.quantity * s.countFactor;
    }
    if (converted === null) {
      return { ok: false, error: `${item.name} is measured in ${item.unit}; use a unit that converts to it.` };
    }
    baseQty = converted;
    if (item.costExempt) value = 0;
    else {
      const packs = await db
        .select({ baseQty: vendorItems.baseQty, packPrice: vendorItems.packPrice, preferred: vendorItems.preferred })
        .from(vendorItems)
        .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
        .where(and(eq(vendorItems.itemId, item.id), eq(vendors.archived, false)));
      const unitCost = itemUnitCost(packs);
      value = unitCost === null ? null : unitCost * baseQty;
    }
  } else {
    const recipe = await db.query.recipes.findFirst({ where: eq(recipes.id, w.recipeId!) });
    if (!recipe) return { ok: false, error: "That recipe no longer exists." };
    name = recipe.name;
    const cost = await getRecipeCost(recipe.id);
    const perServing = cost?.variants[0];
    value = perServing && perServing.complete ? perServing.costPerServing * w.quantity : null;
  }

  await db.insert(wasteEntries).values({
    locationId: loc.id,
    date,
    itemId: w.itemId,
    recipeId: w.recipeId,
    name,
    quantity: w.quantity,
    unit: w.unit,
    baseQty,
    reason: w.reason,
    value,
    note: w.note,
    recordedBy: by,
  });
  refresh();
  return { ok: true, data: { value } };
}

export async function deleteWaste(id: string): Promise<ActionResult<null>> {
  if (!(await getCurrentUser()).can.deleteWaste) {
    return { ok: false, error: "Only a manager can delete waste entries." };
  }
  await db.delete(wasteEntries).where(eq(wasteEntries.id, id));
  refresh();
  return { ok: true, data: null };
}
