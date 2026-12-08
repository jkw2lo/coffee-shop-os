import { and, desc, eq, gte, isNotNull, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { inventoryCountLines, inventoryCounts, wasteEntries } from "@/db/schema";
import { loadStockRows, loadStorageAreas, sheetOrder } from "./data";
import type { CountDetail, CountSummary, WasteRow } from "@/core/inventory/types";

export async function getCounts(locationId: string, limit = 12): Promise<CountSummary[]> {
  const counts = await db
    .select()
    .from(inventoryCounts)
    .where(eq(inventoryCounts.locationId, locationId))
    .orderBy(desc(inventoryCounts.startedAt))
    .limit(limit);
  const lines = counts.length
    ? await db.select({ countId: inventoryCountLines.countId }).from(inventoryCountLines)
    : [];
  const n = new Map<string, number>();
  for (const l of lines) n.set(l.countId, (n.get(l.countId) ?? 0) + 1);
  return counts.map((c) => ({
    id: c.id,
    date: c.date,
    startedAt: c.startedAt.getTime(),
    completedAt: c.completedAt?.getTime() ?? null,
    completedBy: c.completedBy,
    lineCount: n.get(c.id) ?? 0,
  }));
}

export async function getOpenCount(locationId: string) {
  return db.query.inventoryCounts.findFirst({
    where: and(eq(inventoryCounts.locationId, locationId), isNull(inventoryCounts.completedAt)),
  });
}

export async function getCount(id: string): Promise<CountDetail | null> {
  const count = await db.query.inventoryCounts.findFirst({ where: eq(inventoryCounts.id, id) });
  if (!count) return null;
  const [lines, rows, areas, earlier] = await Promise.all([
    db.select().from(inventoryCountLines).where(eq(inventoryCountLines.countId, id)),
    loadStockRows(count.locationId),
    loadStorageAreas(count.locationId),
    // Lines from counts finished before this one started, newest first.
    db
      .select({
        itemId: inventoryCountLines.itemId,
        baseQty: inventoryCountLines.baseQty,
        date: inventoryCounts.date,
      })
      .from(inventoryCountLines)
      .innerJoin(inventoryCounts, eq(inventoryCounts.id, inventoryCountLines.countId))
      .where(
        and(
          eq(inventoryCounts.locationId, count.locationId),
          isNotNull(inventoryCounts.completedAt),
          lt(inventoryCounts.completedAt, count.startedAt),
        ),
      )
      .orderBy(desc(inventoryCounts.completedAt)),
  ]);
  const previous: CountDetail["previous"] = {};
  for (const e of earlier) {
    if (!previous[e.itemId]) previous[e.itemId] = { baseQty: e.baseQty, date: e.date };
  }
  const counted = new Set(lines.map((l) => l.itemId));
  return {
    id: count.id,
    date: count.date,
    completedAt: count.completedAt?.getTime() ?? null,
    completedBy: count.completedBy,
    lines: Object.fromEntries(
      lines.map((l) => [
        l.itemId,
        {
          itemId: l.itemId,
          quantity: l.quantity,
          countedBy: l.countedBy,
          countedAt: l.countedAt.getTime(),
        },
      ]),
    ),
    previous,
    // Untracked items still show if someone counted them on this sheet.
    sheet: sheetOrder(
      rows.map((r) => (counted.has(r.itemId) ? { ...r, tracked: true } : r)),
      areas,
    ),
    areas,
  };
}

export async function getWaste(locationId: string, fromDate: string): Promise<WasteRow[]> {
  const rows = await db
    .select()
    .from(wasteEntries)
    .where(and(eq(wasteEntries.locationId, locationId), gte(wasteEntries.date, fromDate)))
    .orderBy(desc(wasteEntries.createdAt));
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    name: r.name,
    quantity: r.quantity,
    unit: r.unit,
    reason: r.reason,
    value: r.value,
    note: r.note,
    recordedBy: r.recordedBy,
    createdAt: r.createdAt.getTime(),
    itemId: r.itemId,
    recipeId: r.recipeId,
  }));
}
