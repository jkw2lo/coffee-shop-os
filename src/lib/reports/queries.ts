import { and, desc, eq, gt, isNotNull, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  inventoryCountLines,
  inventoryCounts,
  purchaseOrderLines,
  purchaseOrders,
  wasteEntries,
} from "@/db/schema";
import { loadStockRows } from "@/lib/inventory/data";
import { addDays, shopNow } from "@/core/playbook/time";
import { getAllRecipeCosts } from "@/lib/recipes/costs";
import { loadSalesWindow } from "@/lib/sales/usage-data";
import { computeVariance } from "@/core/usage";

export type SalesReport = {
  from: string;
  to: string;
  netSales: number;
  unitsSold: number;
  /** What the matched sales should have cost to make, from recipes. */
  theoreticalCost: number;
  /** Net sales of matched items, the base for food cost %. */
  matchedNetSales: number;
  costComplete: boolean;
  unmatchedNetSales: number;
  unmatchedItems: number;
  wasteValue: number;
  purchases: number;
  daily: { date: string; netSales: number; units: number }[];
  top: { key: string; name: string; units: number; netSales: number; cost: number | null }[];
};

export async function getSalesReport(
  locationId: string,
  timezone: string,
  from: string,
  to: string,
): Promise<SalesReport> {
  const [window, costs, waste, received] = await Promise.all([
    loadSalesWindow(locationId, from, to),
    getAllRecipeCosts(),
    db
      .select({ value: wasteEntries.value, date: wasteEntries.date })
      .from(wasteEntries)
      .where(eq(wasteEntries.locationId, locationId)),
    db
      .select({
        packs: purchaseOrderLines.packsReceived,
        price: purchaseOrderLines.packPrice,
        receivedAt: purchaseOrders.receivedAt,
      })
      .from(purchaseOrderLines)
      .innerJoin(purchaseOrders, eq(purchaseOrders.id, purchaseOrderLines.poId))
      .where(and(eq(purchaseOrders.locationId, locationId), eq(purchaseOrders.status, "received"))),
  ]);

  const daily = new Map<string, { netSales: number; units: number }>();
  for (let d = from; d <= to; d = addDays(d, 1)) daily.set(d, { netSales: 0, units: 0 });

  let theoreticalCost = 0;
  let matchedNetSales = 0;
  let costComplete = true;
  const top = new Map<string, SalesReport["top"][number]>();

  for (const l of window.matched) {
    const recipe = window.ctx.recipes.get(l.recipeId)!;
    const variant = recipe.variants.find((v) => v.id === l.variantId) ?? recipe.variants[0];
    const vc = costs[l.recipeId]?.variants.find((v) => v.variantId === variant?.id);
    const cost = vc ? vc.costPerServing * l.quantity : null;
    if (!vc || !vc.complete) costComplete = false;
    theoreticalCost += cost ?? 0;
    matchedNetSales += l.netSales;
    const key = `${l.recipeId}|${variant?.id ?? ""}`;
    const name =
      recipe.variants.length > 1 || (variant && variant.name !== "Standard")
        ? `${recipe.name} · ${variant?.name}`
        : recipe.name;
    const t = top.get(key) ?? { key, name, units: 0, netSales: 0, cost: 0 };
    t.units += l.quantity;
    t.netSales += l.netSales;
    t.cost = t.cost === null || cost === null ? null : t.cost + cost;
    top.set(key, t);
  }

  const counted = [...window.matched, ...window.unmatched];
  for (const l of counted) {
    const d = daily.get(l.date);
    if (d) {
      d.netSales += l.netSales;
      d.units += l.quantity;
    }
  }

  return {
    from,
    to,
    netSales: counted.reduce((s, l) => s + l.netSales, 0),
    unitsSold: counted.reduce((s, l) => s + l.quantity, 0),
    theoreticalCost,
    matchedNetSales,
    costComplete,
    unmatchedNetSales: window.unmatched.reduce((s, l) => s + l.netSales, 0),
    unmatchedItems: new Set(window.unmatched.map((l) => l.posKey)).size,
    wasteValue: waste
      .filter((w) => w.date >= from && w.date <= to)
      .reduce((s, w) => s + (w.value ?? 0), 0),
    purchases: received
      .filter((r) => {
        if (!r.receivedAt) return false;
        const day = shopNow(timezone, r.receivedAt).date;
        return day >= from && day <= to;
      })
      .reduce((s, r) => s + (r.packs ?? 0) * r.price, 0),
    daily: [...daily].map(([date, v]) => ({ date, ...v })),
    top: [...top.values()].sort((a, b) => b.netSales - a.netSales),
  };
}

export type CompletedCount = { id: string; date: string; completedAt: number; completedBy: string };

export async function getCompletedCounts(locationId: string): Promise<CompletedCount[]> {
  const rows = await db
    .select()
    .from(inventoryCounts)
    .where(and(eq(inventoryCounts.locationId, locationId), isNotNull(inventoryCounts.completedAt)))
    .orderBy(desc(inventoryCounts.completedAt));
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    completedAt: r.completedAt!.getTime(),
    completedBy: r.completedBy,
  }));
}

export type VarianceRow = {
  itemId: string;
  name: string;
  countUnit: string;
  countFactor: number;
  start: number;
  received: number;
  wasted: number;
  used: number;
  expected: number;
  actual: number;
  variance: number;
  value: number | null;
};

export type VarianceReport = {
  start: CompletedCount;
  end: CompletedCount;
  rows: VarianceRow[];
  /** Items counted in only one of the two counts. */
  skipped: string[];
  unmatchedSales: number;
  totalLoss: number;
  totalGain: number;
};

/**
 * For each item counted at both ends: opening count + received − wasted −
 * used by sales = what should be on the shelf, compared with the closing count.
 */
export async function getVarianceReport(
  locationId: string,
  start: CompletedCount,
  end: CompletedCount,
): Promise<VarianceReport> {
  const [startLines, endLines, receipts, waste, stock] = await Promise.all([
    db.select().from(inventoryCountLines).where(eq(inventoryCountLines.countId, start.id)),
    db.select().from(inventoryCountLines).where(eq(inventoryCountLines.countId, end.id)),
    db
      .select({
        itemId: purchaseOrderLines.itemId,
        packs: purchaseOrderLines.packsReceived,
        packBaseQty: purchaseOrderLines.packBaseQty,
      })
      .from(purchaseOrderLines)
      .innerJoin(purchaseOrders, eq(purchaseOrders.id, purchaseOrderLines.poId))
      .where(
        and(
          eq(purchaseOrders.locationId, locationId),
          eq(purchaseOrders.status, "received"),
          gt(purchaseOrders.receivedAt, new Date(start.completedAt)),
          lte(purchaseOrders.receivedAt, new Date(end.completedAt)),
        ),
      ),
    db
      .select({ itemId: wasteEntries.itemId, baseQty: wasteEntries.baseQty })
      .from(wasteEntries)
      .where(
        and(
          eq(wasteEntries.locationId, locationId),
          isNotNull(wasteEntries.itemId),
          gt(wasteEntries.createdAt, new Date(start.completedAt)),
          lte(wasteEntries.createdAt, new Date(end.completedAt)),
        ),
      ),
    loadStockRows(locationId),
  ]);
  const sales = await loadSalesWindow(locationId, addDays(start.date, 1), end.date);

  const startBy = new Map(startLines.map((l) => [l.itemId, l.baseQty]));
  const endBy = new Map(endLines.map((l) => [l.itemId, l.baseQty]));
  const stockBy = new Map(stock.map((r) => [r.itemId, r]));
  const sum = (rows: { itemId: string | null; q: number }[], id: string) =>
    rows.filter((r) => r.itemId === id).reduce((s, r) => s + r.q, 0);
  const receivedRows = receipts.map((r) => ({ itemId: r.itemId, q: (r.packs ?? 0) * r.packBaseQty }));
  const wasteRows = waste.map((w) => ({ itemId: w.itemId, q: w.baseQty ?? 0 }));
  const usedBy = new Map<string, number>();
  for (const day of sales.dailyUsage.values()) {
    for (const [id, q] of day) usedBy.set(id, (usedBy.get(id) ?? 0) + q);
  }

  const ids = new Set([...startBy.keys(), ...endBy.keys()]);
  const rows: VarianceRow[] = [];
  const skipped: string[] = [];
  for (const id of ids) {
    const item = sales.ctx.items.get(id);
    const s = stockBy.get(id);
    const name = item?.name ?? s?.name ?? "Unknown item";
    if (!startBy.has(id) || !endBy.has(id)) {
      skipped.push(name);
      continue;
    }
    const v = computeVariance({
      start: startBy.get(id)!,
      received: sum(receivedRows, id),
      wasted: sum(wasteRows, id),
      used: usedBy.get(id) ?? 0,
      end: endBy.get(id)!,
      unitCost: item?.unitCost ?? null,
    });
    rows.push({
      itemId: id,
      name,
      countUnit: s?.countUnit ?? item?.unit ?? "",
      countFactor: s?.countFactor ?? 1,
      start: startBy.get(id)!,
      received: sum(receivedRows, id),
      wasted: sum(wasteRows, id),
      used: usedBy.get(id) ?? 0,
      expected: v.expected,
      actual: endBy.get(id)!,
      variance: v.variance,
      value: v.value,
    });
  }
  rows.sort((a, b) => (a.value ?? 0) - (b.value ?? 0) || a.name.localeCompare(b.name));
  return {
    start,
    end,
    rows,
    skipped: skipped.sort(),
    unmatchedSales: sales.unmatched.reduce((s, l) => s + l.quantity, 0),
    totalLoss: rows.reduce((s, r) => s + Math.min(0, r.value ?? 0), 0),
    totalGain: rows.reduce((s, r) => s + Math.max(0, r.value ?? 0), 0),
  };
}
