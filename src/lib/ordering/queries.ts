import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { purchaseOrderLines, purchaseOrders, vendorItems, vendors, items } from "@/db/schema";
import { loadStockRows } from "@/lib/inventory/data";
import { suggestPacks } from "@/core/inventory/levels";
import type { StockRow } from "@/core/inventory/types";
import { describePack } from "@/core/money";
import type { ShopNow } from "@/core/playbook/time";
import { nextDeliveryDay, nextOrderDay } from "@/core/ordering/schedule";
import type { OrderDetail, OrderListRow, ScheduleRow } from "@/core/ordering/types";

function suggestionFor(row: StockRow | undefined, packBaseQty: number) {
  if (!row || !row.tracked) return 0;
  return suggestPacks({
    parBase: row.parLevel === null ? null : row.parLevel * row.countFactor,
    onHandBase: row.onHandBase,
    packBaseQty,
  });
}

/** Each vendor's next order day, open order and how many items need ordering. */
export async function getOrderSchedule(locationId: string, now: ShopNow): Promise<ScheduleRow[]> {
  const [vendorRows, stock, open, sentToday] = await Promise.all([
    db.select().from(vendors).where(eq(vendors.archived, false)).orderBy(asc(vendors.name)),
    loadStockRows(locationId),
    db
      .select({ id: purchaseOrders.id, vendorId: purchaseOrders.vendorId, status: purchaseOrders.status })
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.locationId, locationId),
          inArray(purchaseOrders.status, ["draft", "sent"]),
        ),
      )
      .orderBy(desc(purchaseOrders.createdAt)),
    db
      .select({ vendorId: purchaseOrders.vendorId })
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.locationId, locationId),
          eq(purchaseOrders.orderDate, now.date),
          ne(purchaseOrders.status, "draft"),
          ne(purchaseOrders.status, "cancelled"),
        ),
      ),
  ]);
  const lineCounts = open.length
    ? await db
        .select({ poId: purchaseOrderLines.poId })
        .from(purchaseOrderLines)
        .where(inArray(purchaseOrderLines.poId, open.map((o) => o.id)))
    : [];
  const linesByPo = new Map<string, number>();
  for (const l of lineCounts) linesByPo.set(l.poId, (linesByPo.get(l.poId) ?? 0) + 1);
  const sentTodayIds = new Set(sentToday.map((s) => s.vendorId));

  return vendorRows
    .map((v) => {
      const next = nextOrderDay(v.orderDays, v.cutoffTime, now);
      const orderedToday = v.orderDays.includes(now.weekday);
      const missedToday =
        orderedToday && !!next && !next.isToday && !sentTodayIds.has(v.id);
      const o = open.find((x) => x.vendorId === v.id);
      const suggestedCount = stock.filter(
        (r) => r.costPack?.vendorId === v.id && suggestionFor(r, r.costPack.baseQty) > 0,
      ).length;
      return {
        vendorId: v.id,
        vendorName: v.name,
        nextOrderDate: next?.date ?? null,
        isToday: next?.isToday ?? false,
        cutoffTime: v.cutoffTime,
        missedToday,
        deliveryDate: next ? nextDeliveryDay(v.deliveryDays, next.date) : null,
        openOrder: o ? { id: o.id, status: o.status, lineCount: linesByPo.get(o.id) ?? 0 } : null,
        suggestedCount,
        minimumOrder: v.minimumOrder,
      };
    })
    .sort(
      (a, b) =>
        Number(b.missedToday) - Number(a.missedToday) ||
        (a.nextOrderDate ?? "9999").localeCompare(b.nextOrderDate ?? "9999") ||
        a.vendorName.localeCompare(b.vendorName),
    );
}

export async function getOrders(locationId: string, limit = 30): Promise<OrderListRow[]> {
  const pos = await db
    .select({
      id: purchaseOrders.id,
      vendorId: purchaseOrders.vendorId,
      vendorName: vendors.name,
      status: purchaseOrders.status,
      orderDate: purchaseOrders.orderDate,
      expectedDate: purchaseOrders.expectedDate,
      sentAt: purchaseOrders.sentAt,
      receivedAt: purchaseOrders.receivedAt,
    })
    .from(purchaseOrders)
    .innerJoin(vendors, eq(vendors.id, purchaseOrders.vendorId))
    .where(eq(purchaseOrders.locationId, locationId))
    .orderBy(desc(purchaseOrders.createdAt))
    .limit(limit);
  if (!pos.length) return [];
  const lines = await db
    .select()
    .from(purchaseOrderLines)
    .where(inArray(purchaseOrderLines.poId, pos.map((p) => p.id)));
  return pos.map((p) => {
    const mine = lines.filter((l) => l.poId === p.id);
    return {
      ...p,
      sentAt: p.sentAt?.getTime() ?? null,
      receivedAt: p.receivedAt?.getTime() ?? null,
      total: mine.reduce((s, l) => s + l.packsOrdered * l.packPrice, 0),
      lineCount: mine.length,
      shortCount: mine.filter((l) => l.packsReceived !== null && l.packsReceived < l.packsOrdered).length,
    };
  });
}

export async function getOrder(id: string, shopName: string): Promise<OrderDetail | null> {
  const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, id) });
  if (!po) return null;
  const [vendor, lines, packs, stock] = await Promise.all([
    db.query.vendors.findFirst({ where: eq(vendors.id, po.vendorId) }),
    db
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.poId, id))
      .orderBy(asc(purchaseOrderLines.sortOrder)),
    db
      .select({
        vendorItemId: vendorItems.id,
        itemId: vendorItems.itemId,
        itemName: items.name,
        archived: items.archived,
        packCount: vendorItems.packCount,
        innerSize: vendorItems.innerSize,
        innerUnit: vendorItems.innerUnit,
        baseQty: vendorItems.baseQty,
        packPrice: vendorItems.packPrice,
      })
      .from(vendorItems)
      .innerJoin(items, eq(items.id, vendorItems.itemId))
      .where(eq(vendorItems.vendorId, po.vendorId))
      .orderBy(asc(items.name)),
    loadStockRows(po.locationId),
  ]);
  if (!vendor) return null;
  const stockBy = new Map(stock.map((r) => [r.itemId, r]));
  const onOrder = new Set(lines.map((l) => l.vendorItemId));

  return {
    id: po.id,
    status: po.status,
    orderDate: po.orderDate,
    expectedDate: po.expectedDate,
    note: po.note,
    sentAt: po.sentAt?.getTime() ?? null,
    sentBy: po.sentBy,
    receivedAt: po.receivedAt?.getTime() ?? null,
    receivedBy: po.receivedBy,
    shopName,
    vendor: {
      id: vendor.id,
      name: vendor.name,
      repName: vendor.repName,
      email: vendor.email,
      phone: vendor.phone,
      website: vendor.website,
      accountNumber: vendor.accountNumber,
      minimumOrder: vendor.minimumOrder,
    },
    lines: lines.map((l) => {
      const s = stockBy.get(l.itemId);
      return {
        id: l.id,
        itemId: l.itemId,
        vendorItemId: l.vendorItemId,
        itemName: l.itemName,
        sku: l.sku,
        packDescription: l.packDescription,
        packBaseQty: l.packBaseQty,
        packPrice: l.packPrice,
        packsOrdered: l.packsOrdered,
        packsReceived: l.packsReceived,
        receivedNote: l.receivedNote,
        onHandBase: s?.onHandBase ?? null,
        parLevel: s?.parLevel ?? null,
        countUnit: s?.countUnit ?? "",
        countFactor: s?.countFactor ?? 1,
        suggested: suggestionFor(s, l.packBaseQty),
      };
    }),
    addable: packs
      .filter((p) => !p.archived && !onOrder.has(p.vendorItemId))
      .map((p) => ({
        vendorItemId: p.vendorItemId,
        itemId: p.itemId,
        itemName: p.itemName,
        packDescription: describePack(p),
        packPrice: p.packPrice,
        suggested: suggestionFor(stockBy.get(p.itemId), p.baseQty),
      })),
  };
}
