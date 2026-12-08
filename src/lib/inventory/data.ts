import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import {
  inventoryCountLines,
  inventoryCounts,
  items,
  itemStock,
  purchaseOrderLines,
  purchaseOrders,
  storageAreas,
  vendorItems,
  vendors,
  wasteEntries,
} from "@/db/schema";
import { describePack } from "@/core/money";
import { addDays } from "@/core/playbook/time";
import { loadSalesWindow, usageAfter } from "@/lib/sales/usage-data";
import { costPackOf } from "@/lib/stock/queries";
import { estimateOnHand, stockStatus, type Movement } from "@/core/inventory/levels";
import type { CostPack, StockRow, StorageAreaRow } from "@/core/inventory/types";

/**
 * Every stockable item at a location with its settings and estimated
 * on-hand: last completed count + deliveries received since − waste since.
 * Always read fresh; counts and deliveries change through the day.
 */
export async function loadStockRows(locationId: string): Promise<StockRow[]> {
  const [itemRows, settings, areas, packs, countLines, receipts, waste] = await Promise.all([
    db
      .select({
        id: items.id,
        name: items.name,
        category: items.category,
        unit: items.unit,
        costExempt: items.costExempt,
      })
      .from(items)
      .where(eq(items.archived, false))
      .orderBy(asc(items.name)),
    db.select().from(itemStock).where(eq(itemStock.locationId, locationId)),
    db.select().from(storageAreas).where(eq(storageAreas.locationId, locationId)),
    db
      .select({
        vendorItemId: vendorItems.id,
        itemId: vendorItems.itemId,
        vendorId: vendors.id,
        vendorName: vendors.name,
        sku: vendorItems.sku,
        packCount: vendorItems.packCount,
        innerSize: vendorItems.innerSize,
        innerUnit: vendorItems.innerUnit,
        baseQty: vendorItems.baseQty,
        packPrice: vendorItems.packPrice,
        preferred: vendorItems.preferred,
      })
      .from(vendorItems)
      .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
      .where(eq(vendors.archived, false)),
    // Each item's lines from completed counts, newest first.
    db
      .select({
        itemId: inventoryCountLines.itemId,
        baseQty: inventoryCountLines.baseQty,
        completedAt: inventoryCounts.completedAt,
        countDate: inventoryCounts.date,
      })
      .from(inventoryCountLines)
      .innerJoin(inventoryCounts, eq(inventoryCounts.id, inventoryCountLines.countId))
      .where(
        and(eq(inventoryCounts.locationId, locationId), isNotNull(inventoryCounts.completedAt)),
      )
      .orderBy(desc(inventoryCounts.completedAt)),
    db
      .select({
        itemId: purchaseOrderLines.itemId,
        packs: purchaseOrderLines.packsReceived,
        packBaseQty: purchaseOrderLines.packBaseQty,
        at: purchaseOrders.receivedAt,
      })
      .from(purchaseOrderLines)
      .innerJoin(purchaseOrders, eq(purchaseOrders.id, purchaseOrderLines.poId))
      .where(
        and(eq(purchaseOrders.locationId, locationId), eq(purchaseOrders.status, "received")),
      ),
    db
      .select({
        itemId: wasteEntries.itemId,
        baseQty: wasteEntries.baseQty,
        at: wasteEntries.createdAt,
      })
      .from(wasteEntries)
      .where(and(eq(wasteEntries.locationId, locationId), isNotNull(wasteEntries.itemId))),
  ]);

  const settingsBy = new Map(settings.map((s) => [s.itemId, s]));
  const areaBy = new Map(areas.map((a) => [a.id, a]));
  const lastCount = new Map<string, Movement>();
  const lastCountDate = new Map<string, string>();
  for (const l of countLines) {
    if (!lastCount.has(l.itemId) && l.completedAt) {
      lastCount.set(l.itemId, { baseQty: l.baseQty, at: l.completedAt.getTime() });
      lastCountDate.set(l.itemId, l.countDate);
    }
  }

  // Sales since each item's last count use it up. Counts are taken as done
  // after that day's sales, so only later days are subtracted.
  const earliestCount = [...lastCountDate.values()].sort()[0];
  const sales = earliestCount
    ? await loadSalesWindow(locationId, addDays(earliestCount, 1), "9999-12-31")
    : null;
  const group = <T extends { itemId: string | null }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) if (r.itemId) m.set(r.itemId, [...(m.get(r.itemId) ?? []), r]);
    return m;
  };
  const packsBy = group(packs);
  const receiptsBy = group(receipts);
  const wasteBy = group(waste);

  return itemRows.map((item) => {
    const s = settingsBy.get(item.id);
    const itemPacks: CostPack[] = (packsBy.get(item.id) ?? []).map((p) => ({
      vendorItemId: p.vendorItemId,
      vendorId: p.vendorId,
      vendorName: p.vendorName,
      sku: p.sku,
      description: describePack(p),
      baseQty: p.baseQty,
      packPrice: p.packPrice,
      innerSize: p.innerSize,
      innerUnit: p.innerUnit,
      packCount: p.packCount,
    }));
    const costRaw = costPackOf(packsBy.get(item.id) ?? []);
    const costPack = costRaw
      ? (itemPacks.find((p) => p.vendorItemId === costRaw.vendorItemId) ?? null)
      : null;
    const onHand = estimateOnHand({
      lastCount: lastCount.get(item.id) ?? null,
      receipts: (receiptsBy.get(item.id) ?? [])
        .filter((r) => r.at && r.packs)
        .map((r) => ({ baseQty: r.packs! * r.packBaseQty, at: r.at!.getTime() })),
      waste: (wasteBy.get(item.id) ?? [])
        .filter((w) => w.baseQty)
        .map((w) => ({ baseQty: w.baseQty!, at: w.at.getTime() })),
    });
    const usedSinceCount =
      sales && lastCountDate.has(item.id)
        ? usageAfter(sales.dailyUsage, item.id, lastCountDate.get(item.id)!)
        : 0;
    const onHandBase = onHand.baseQty === null ? null : Math.max(0, onHand.baseQty - usedSinceCount);
    const countFactor = s?.countFactor ?? 1;
    const parLevel = s?.parLevel ?? null;
    const area = s?.storageAreaId ? areaBy.get(s.storageAreaId) : undefined;
    return {
      itemId: item.id,
      name: item.name,
      category: item.category,
      unit: item.unit,
      // Items that aren't bought per unit (tap water, house ice) aren't counted by default.
      tracked: s ? s.tracked : !item.costExempt,
      storageAreaId: area?.id ?? null,
      storageAreaName: area?.name ?? null,
      shelfOrder: s?.shelfOrder ?? 0,
      countUnit: s?.countUnit ?? item.unit,
      countFactor,
      parLevel,
      onHandBase,
      usedSinceCount,
      countedAt: onHand.countedAt,
      status: stockStatus(onHandBase, parLevel === null ? null : parLevel * countFactor),
      costPack,
      packs: itemPacks,
    };
  });
}

export async function loadStorageAreas(locationId: string): Promise<StorageAreaRow[]> {
  return db
    .select({ id: storageAreas.id, name: storageAreas.name, sortOrder: storageAreas.sortOrder })
    .from(storageAreas)
    .where(eq(storageAreas.locationId, locationId))
    .orderBy(asc(storageAreas.sortOrder), asc(storageAreas.name));
}

/** Count-sheet order: storage areas in walk order, then shelf order, then name. */
export function sheetOrder(rows: StockRow[], areas: StorageAreaRow[]): StockRow[] {
  const areaIndex = new Map(areas.map((a, i) => [a.id, i]));
  return rows
    .filter((r) => r.tracked)
    .sort(
      (a, b) =>
        (areaIndex.get(a.storageAreaId ?? "") ?? 999) - (areaIndex.get(b.storageAreaId ?? "") ?? 999) ||
        a.shelfOrder - b.shelfOrder ||
        a.name.localeCompare(b.name),
    );
}
