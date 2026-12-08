"use server";

import { and, eq, ne } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import {
  customUnits,
  items,
  recipeComponents,
  vendorItemPrices,
  vendorItems,
  vendors,
} from "@/db/schema";
import { ITEMS_TAG, RECIPES_TAG, UNITS_TAG, VENDORS_TAG } from "@/lib/tags";
import { getCurrentUser } from "@/lib/session";
import { convert, customUnitMap, dimensionOf } from "@/core/units";
import {
  customUnitFormSchema,
  itemFormSchema,
  vendorFormSchema,
  vendorItemFormSchema,
} from "@/core/stock/validation";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const NO_PERMISSION = { ok: false as const, error: "You don't have permission to manage stock." };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.map(String).join(".");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

async function loadUnits() {
  return customUnitMap(await db.select().from(customUnits));
}

/** Prices feed recipe costs, so stock changes refresh recipes too. */
function refreshStock() {
  updateTag(ITEMS_TAG);
  updateTag(VENDORS_TAG);
  updateTag(RECIPES_TAG);
}

// ── Items ────────────────────────────────────────────────────────────────

export async function saveItem(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = itemFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the item details.",
      fieldErrors: fieldErrors(parsed.error.issues),
    };
  }
  const { id, ...fields } = parsed.data;

  const clash = await db.query.items.findFirst({
    where: id
      ? and(eq(items.name, fields.name), ne(items.id, id))
      : eq(items.name, fields.name),
  });
  if (clash) return { ok: false, error: `An item called "${fields.name}" already exists.` };

  if (!id) {
    const [row] = await db.insert(items).values(fields).returning({ id: items.id });
    refreshStock();
    return { ok: true, data: { id: row.id } };
  }

  const existing = await db.query.items.findFirst({ where: eq(items.id, id) });
  if (!existing) return { ok: false, error: "This item no longer exists." };

  // A new base unit means every pack's base quantity must be recalculated.
  const units = await loadUnits();
  const packs =
    existing.unit === fields.unit
      ? []
      : await db.select().from(vendorItems).where(eq(vendorItems.itemId, id));
  const recalculated: { id: string; baseQty: number }[] = [];
  for (const p of packs) {
    const baseQty = convert(p.packCount * p.innerSize, p.innerUnit, fields.unit, units);
    if (baseQty === null) {
      return {
        ok: false,
        error: `A vendor pack is sold in ${p.innerUnit}, which can't convert to ${fields.unit}. Update that pack first.`,
      };
    }
    recalculated.push({ id: p.id, baseQty });
  }

  await db.transaction(async (tx) => {
    await tx.update(items).set({ ...fields, updatedAt: new Date() }).where(eq(items.id, id));
    for (const r of recalculated) {
      await tx.update(vendorItems).set({ baseQty: r.baseQty }).where(eq(vendorItems.id, r.id));
    }
  });
  refreshStock();
  return { ok: true, data: { id } };
}

export async function setItemArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  if (archived) {
    const used = await db.query.recipeComponents.findFirst({
      where: eq(recipeComponents.itemId, id),
    });
    if (used) {
      return {
        ok: false,
        error: "This item is used in a recipe. Remove it from those recipes before archiving.",
      };
    }
  }
  await db.update(items).set({ archived, updatedAt: new Date() }).where(eq(items.id, id));
  refreshStock();
  return { ok: true, data: null };
}

// ── Vendor packs and prices ──────────────────────────────────────────────

export async function saveVendorItem(
  raw: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = vendorItemFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the pack details.",
      fieldErrors: fieldErrors(parsed.error.issues),
    };
  }
  const { id, ...input } = parsed.data;

  const item = await db.query.items.findFirst({ where: eq(items.id, input.itemId) });
  if (!item) return { ok: false, error: "This item no longer exists." };
  const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, input.vendorId) });
  if (!vendor) return { ok: false, error: "That vendor no longer exists." };

  const baseQty = convert(
    input.packCount * input.innerSize,
    input.innerUnit,
    item.unit,
    await loadUnits(),
  );
  if (baseQty === null || baseQty <= 0) {
    return {
      ok: false,
      error: `${item.name} is measured in ${item.unit}, so the pack size needs a unit that converts to ${item.unit}.`,
      fieldErrors: { innerUnit: `Must convert to ${item.unit}` },
    };
  }

  const savedId = await db.transaction(async (tx) => {
    if (input.preferred) {
      await tx
        .update(vendorItems)
        .set({ preferred: false })
        .where(eq(vendorItems.itemId, input.itemId));
    }
    if (!id) {
      const [row] = await tx
        .insert(vendorItems)
        .values({ ...input, baseQty })
        .returning({ id: vendorItems.id });
      await tx.insert(vendorItemPrices).values({ vendorItemId: row.id, price: input.packPrice });
      return row.id;
    }
    const existing = await tx.query.vendorItems.findFirst({ where: eq(vendorItems.id, id) });
    if (!existing) throw new Error("missing");
    await tx
      .update(vendorItems)
      .set({ ...input, baseQty, updatedAt: new Date() })
      .where(eq(vendorItems.id, id));
    if (existing.packPrice !== input.packPrice) {
      await tx.insert(vendorItemPrices).values({ vendorItemId: id, price: input.packPrice });
    }
    return id;
  }).catch(() => null);

  if (!savedId) return { ok: false, error: "This pack no longer exists." };
  refreshStock();
  return { ok: true, data: { id: savedId } };
}

export async function deleteVendorItem(id: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  await db.delete(vendorItemPrices).where(eq(vendorItemPrices.vendorItemId, id));
  await db.delete(vendorItems).where(eq(vendorItems.id, id));
  refreshStock();
  return { ok: true, data: null };
}

// ── Vendors ──────────────────────────────────────────────────────────────

export async function saveVendor(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = vendorFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the vendor details.",
      fieldErrors: fieldErrors(parsed.error.issues),
    };
  }
  const { id, ...fields } = parsed.data;

  const clash = await db.query.vendors.findFirst({
    where: id
      ? and(eq(vendors.name, fields.name), ne(vendors.id, id))
      : eq(vendors.name, fields.name),
  });
  if (clash) return { ok: false, error: `A vendor called "${fields.name}" already exists.` };

  if (!id) {
    const [row] = await db.insert(vendors).values(fields).returning({ id: vendors.id });
    refreshStock();
    return { ok: true, data: { id: row.id } };
  }
  const updated = await db
    .update(vendors)
    .set({ ...fields, updatedAt: new Date() })
    .where(eq(vendors.id, id))
    .returning({ id: vendors.id });
  if (!updated.length) return { ok: false, error: "This vendor no longer exists." };
  refreshStock();
  return { ok: true, data: { id } };
}

export async function setVendorArchived(
  id: string,
  archived: boolean,
): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  await db.update(vendors).set({ archived, updatedAt: new Date() }).where(eq(vendors.id, id));
  refreshStock();
  return { ok: true, data: null };
}

// ── Custom units ─────────────────────────────────────────────────────────

export async function saveCustomUnit(raw: unknown): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  const parsed = customUnitFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the unit." };
  }
  const name = parsed.data.name.toLowerCase();
  const units = await loadUnits();
  if (dimensionOf(name, units) !== null && !units.has(name)) {
    return { ok: false, error: `"${name}" is already a standard unit.` };
  }
  units.delete(name);
  if (dimensionOf(parsed.data.unit, units) === null) {
    return {
      ok: false,
      error: `Define it in a unit like g, ml or each, not "${parsed.data.unit}".`,
    };
  }
  await db
    .insert(customUnits)
    .values({ ...parsed.data, name })
    .onConflictDoUpdate({
      target: customUnits.name,
      set: { quantity: parsed.data.quantity, unit: parsed.data.unit },
    });
  updateTag(UNITS_TAG);
  updateTag(RECIPES_TAG);
  return { ok: true, data: null };
}

export async function deleteCustomUnit(id: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.canManageStock) return NO_PERMISSION;
  await db.delete(customUnits).where(eq(customUnits.id, id));
  updateTag(UNITS_TAG);
  updateTag(RECIPES_TAG);
  return { ok: true, data: null };
}
