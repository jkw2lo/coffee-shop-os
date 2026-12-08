import { asc, desc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  customUnits,
  items,
  recipeComponents,
  recipes,
  vendorItemPrices,
  vendorItems,
  vendors,
} from "@/db/schema";
import { ITEMS_TAG, UNITS_TAG, VENDORS_TAG } from "@/lib/tags";
import type {
  CustomUnitRow,
  ItemDetail,
  ItemListEntry,
  PackInfo,
  VendorDetail,
  VendorListEntry,
  VendorOption,
} from "@/core/stock/types";


const packColumns = {
  id: vendorItems.id,
  itemId: vendorItems.itemId,
  vendorId: vendorItems.vendorId,
  vendorName: vendors.name,
  sku: vendorItems.sku,
  packCount: vendorItems.packCount,
  innerSize: vendorItems.innerSize,
  innerUnit: vendorItems.innerUnit,
  baseQty: vendorItems.baseQty,
  packPrice: vendorItems.packPrice,
  preferred: vendorItems.preferred,
  updatedAt: vendorItems.updatedAt,
};

type PackRow = {
  id: string;
  itemId: string;
  vendorId: string;
  vendorName: string;
  sku: string;
  packCount: number;
  innerSize: number;
  innerUnit: string;
  baseQty: number;
  packPrice: number;
  preferred: boolean;
  updatedAt: Date;
};

function toPack(r: PackRow): PackInfo {
  return {
    id: r.id,
    vendorId: r.vendorId,
    vendorName: r.vendorName,
    sku: r.sku,
    packCount: r.packCount,
    innerSize: r.innerSize,
    innerUnit: r.innerUnit,
    baseQty: r.baseQty,
    packPrice: r.packPrice,
    preferred: r.preferred,
    updatedAt: r.updatedAt.getTime(),
  };
}

/** The pack whose price sets the item's cost: preferred, else cheapest per unit. */
export function costPackOf<T extends { preferred: boolean; packPrice: number; baseQty: number }>(
  packs: T[],
): T | null {
  const valid = packs.filter((p) => p.baseQty > 0);
  return (
    valid.find((p) => p.preferred) ??
    [...valid].sort((a, b) => a.packPrice / a.baseQty - b.packPrice / b.baseQty)[0] ??
    null
  );
}

export async function getItemList(): Promise<ItemListEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(ITEMS_TAG, VENDORS_TAG);

  const [rows, packs, usage] = await Promise.all([
    db.select().from(items).orderBy(asc(items.name)),
    db
      .select(packColumns)
      .from(vendorItems)
      .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
      .where(eq(vendors.archived, false)),
    db
      .selectDistinct({
        itemId: recipeComponents.itemId,
        recipeId: recipeComponents.recipeId,
      })
      .from(recipeComponents),
  ]);

  const packsByItem = new Map<string, PackRow[]>();
  for (const p of packs) {
    packsByItem.set(p.itemId, [...(packsByItem.get(p.itemId) ?? []), p]);
  }
  const usageCount = new Map<string, number>();
  for (const u of usage) {
    if (u.itemId) usageCount.set(u.itemId, (usageCount.get(u.itemId) ?? 0) + 1);
  }

  return rows.map((r) => {
    const itemPacks = packsByItem.get(r.id) ?? [];
    const cost = costPackOf(itemPacks);
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      unit: r.unit,
      allergens: r.allergens,
      archived: r.archived,
      costExempt: r.costExempt,
      costPack: cost ? toPack(cost) : null,
      vendorCount: new Set(itemPacks.map((p) => p.vendorId)).size,
      usedInCount: usageCount.get(r.id) ?? 0,
    };
  });
}

export async function getItem(id: string): Promise<ItemDetail | null> {
  "use cache";
  cacheLife("max");
  cacheTag(ITEMS_TAG, VENDORS_TAG);

  const item = await db.query.items.findFirst({ where: eq(items.id, id) });
  if (!item) return null;

  const [packs, usedIn] = await Promise.all([
    db
      .select(packColumns)
      .from(vendorItems)
      .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
      .where(eq(vendorItems.itemId, id))
      .orderBy(desc(vendorItems.preferred), asc(vendors.name)),
    db
      .selectDistinct({ id: recipes.id, name: recipes.name })
      .from(recipeComponents)
      .innerJoin(recipes, eq(recipes.id, recipeComponents.recipeId))
      .where(eq(recipeComponents.itemId, id))
      .orderBy(asc(recipes.name)),
  ]);

  const history = packs.length
    ? await db
        .select()
        .from(vendorItemPrices)
        .where(
          inArray(
            vendorItemPrices.vendorItemId,
            packs.map((p) => p.id),
          ),
        )
        .orderBy(desc(vendorItemPrices.recordedAt))
    : [];

  return {
    id: item.id,
    name: item.name,
    category: item.category,
    unit: item.unit,
    allergens: item.allergens,
    notes: item.notes ?? "",
    costExempt: item.costExempt,
    archived: item.archived,
    packs: packs.map((p) => ({
      ...toPack(p),
      history: history
        .filter((h) => h.vendorItemId === p.id)
        .slice(0, 10)
        .map((h) => ({ price: h.price, recordedAt: h.recordedAt.getTime() })),
    })),
    usedIn,
  };
}

export async function getVendorList(): Promise<VendorListEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(VENDORS_TAG);

  const [rows, links] = await Promise.all([
    db.select().from(vendors).orderBy(asc(vendors.name)),
    db.select({ vendorId: vendorItems.vendorId }).from(vendorItems),
  ]);
  const counts = new Map<string, number>();
  for (const l of links) counts.set(l.vendorId, (counts.get(l.vendorId) ?? 0) + 1);

  return rows.map((v) => ({
    id: v.id,
    name: v.name,
    repName: v.repName,
    phone: v.phone,
    email: v.email,
    accountNumber: v.accountNumber,
    website: v.website,
    orderDays: v.orderDays,
    cutoffTime: v.cutoffTime,
    deliveryDays: v.deliveryDays,
    minimumOrder: v.minimumOrder,
    paymentTerms: v.paymentTerms,
    notes: v.notes,
    archived: v.archived,
    itemCount: counts.get(v.id) ?? 0,
  }));
}

export async function getVendor(id: string): Promise<VendorDetail | null> {
  "use cache";
  cacheLife("max");
  cacheTag(VENDORS_TAG, ITEMS_TAG);

  const v = await db.query.vendors.findFirst({ where: eq(vendors.id, id) });
  if (!v) return null;
  const packs = await db
    .select({ ...packColumns, itemName: items.name, itemUnit: items.unit })
    .from(vendorItems)
    .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
    .innerJoin(items, eq(items.id, vendorItems.itemId))
    .where(eq(vendorItems.vendorId, id))
    .orderBy(asc(items.name));

  return {
    id: v.id,
    name: v.name,
    repName: v.repName,
    phone: v.phone,
    email: v.email,
    accountNumber: v.accountNumber,
    website: v.website,
    orderDays: v.orderDays,
    cutoffTime: v.cutoffTime,
    deliveryDays: v.deliveryDays,
    minimumOrder: v.minimumOrder,
    paymentTerms: v.paymentTerms,
    notes: v.notes,
    archived: v.archived,
    items: packs.map((p) => ({
      ...toPack(p),
      itemId: p.itemId,
      itemName: p.itemName,
      itemUnit: p.itemUnit,
    })),
  };
}

export async function getVendorOptions(): Promise<VendorOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(VENDORS_TAG);
  return db
    .select({ id: vendors.id, name: vendors.name })
    .from(vendors)
    .where(eq(vendors.archived, false))
    .orderBy(asc(vendors.name));
}

export async function getCustomUnits(): Promise<CustomUnitRow[]> {
  "use cache";
  cacheLife("max");
  cacheTag(UNITS_TAG);
  return db.select().from(customUnits).orderBy(asc(customUnits.name));
}
