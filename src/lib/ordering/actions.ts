"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { items, purchaseOrderLines, purchaseOrders, vendorItems, vendors } from "@/db/schema";
import { loadStockRows } from "@/lib/inventory/data";
import { suggestPacks } from "@/core/inventory/levels";
import { describePack } from "@/core/money";
import { shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { nextDeliveryDay } from "@/core/ordering/schedule";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const NO_PERMISSION = { ok: false as const, error: "You don't have permission to change orders." };

async function canDraft() {
  return (await getCurrentUser()).can.draftOrders;
}

type Po = typeof purchaseOrders.$inferSelect;

async function editableOrder(
  poId: string,
): Promise<{ ok: true; po: Po } | { ok: false; error: string }> {
  const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, poId) });
  if (!po) return { ok: false, error: "This order no longer exists." };
  if (po.status !== "draft") return { ok: false, error: "Only a draft order can be changed." };
  return { ok: true, po };
}

/**
 * Opens the vendor's draft order, or starts one filled with everything from
 * this vendor that's below par (rounded up to whole packs).
 */
export async function startOrder(vendorId: string): Promise<ActionResult<{ poId: string }>> {
  if (!(await canDraft())) return NO_PERMISSION;
  const loc = await getMainLocation();
  const draft = await db.query.purchaseOrders.findFirst({
    where: and(
      eq(purchaseOrders.vendorId, vendorId),
      eq(purchaseOrders.locationId, loc.id),
      eq(purchaseOrders.status, "draft"),
    ),
  });
  if (draft) return { ok: true, data: { poId: draft.id } };

  const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, vendorId) });
  if (!vendor || vendor.archived) return { ok: false, error: "That vendor isn't available." };

  const today = shopNow(loc.timezone).date;
  const stock = await loadStockRows(loc.id);
  const lines = stock
    .filter((r) => r.tracked && r.costPack?.vendorId === vendorId)
    .map((r) => ({
      row: r,
      pack: r.costPack!,
      packs: suggestPacks({
        parBase: r.parLevel === null ? null : r.parLevel * r.countFactor,
        onHandBase: r.onHandBase,
        packBaseQty: r.costPack!.baseQty,
      }),
    }))
    .filter((l) => l.packs > 0);

  const poId = await db.transaction(async (tx) => {
    const [po] = await tx
      .insert(purchaseOrders)
      .values({
        locationId: loc.id,
        vendorId,
        orderDate: today,
        expectedDate: nextDeliveryDay(vendor.deliveryDays, today),
      })
      .returning({ id: purchaseOrders.id });
    if (lines.length) {
      await tx.insert(purchaseOrderLines).values(
        lines.map((l, i) => ({
          poId: po.id,
          itemId: l.row.itemId,
          vendorItemId: l.pack.vendorItemId,
          itemName: l.row.name,
          sku: l.pack.sku,
          packDescription: l.pack.description,
          packBaseQty: l.pack.baseQty,
          packPrice: l.pack.packPrice,
          packsOrdered: l.packs,
          sortOrder: i,
        })),
      );
    }
    return po.id;
  });
  refresh();
  return { ok: true, data: { poId } };
}

export async function setLinePacks(lineId: string, packs: number): Promise<ActionResult<null>> {
  if (!(await canDraft())) return NO_PERMISSION;
  if (!Number.isFinite(packs) || packs < 0 || packs > 10_000) {
    return { ok: false, error: "Enter a number of packs." };
  }
  const line = await db.query.purchaseOrderLines.findFirst({ where: eq(purchaseOrderLines.id, lineId) });
  if (!line) return { ok: false, error: "That line was removed." };
  const check = await editableOrder(line.poId);
  if (!check.ok) return check;
  await db.update(purchaseOrderLines).set({ packsOrdered: packs }).where(eq(purchaseOrderLines.id, lineId));
  refresh();
  return { ok: true, data: null };
}

export async function addLine(poId: string, vendorItemId: string): Promise<ActionResult<null>> {
  if (!(await canDraft())) return NO_PERMISSION;
  const check = await editableOrder(poId);
  if (!check.ok) return check;
  const pack = await db
    .select({
      id: vendorItems.id,
      vendorId: vendorItems.vendorId,
      itemId: vendorItems.itemId,
      itemName: items.name,
      sku: vendorItems.sku,
      packCount: vendorItems.packCount,
      innerSize: vendorItems.innerSize,
      innerUnit: vendorItems.innerUnit,
      baseQty: vendorItems.baseQty,
      packPrice: vendorItems.packPrice,
    })
    .from(vendorItems)
    .innerJoin(items, eq(items.id, vendorItems.itemId))
    .where(eq(vendorItems.id, vendorItemId))
    .then((r) => r[0]);
  if (!pack || pack.vendorId !== check.po.vendorId) {
    return { ok: false, error: "That item isn't sold by this vendor." };
  }
  const count = (await db.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, poId))).length;
  await db.insert(purchaseOrderLines).values({
    poId,
    itemId: pack.itemId,
    vendorItemId: pack.id,
    itemName: pack.itemName,
    sku: pack.sku,
    packDescription: describePack(pack),
    packBaseQty: pack.baseQty,
    packPrice: pack.packPrice,
    packsOrdered: 1,
    sortOrder: count,
  });
  refresh();
  return { ok: true, data: null };
}

export async function removeLine(lineId: string): Promise<ActionResult<null>> {
  if (!(await canDraft())) return NO_PERMISSION;
  const line = await db.query.purchaseOrderLines.findFirst({ where: eq(purchaseOrderLines.id, lineId) });
  if (!line) return { ok: true, data: null };
  const check = await editableOrder(line.poId);
  if (!check.ok) return check;
  await db.delete(purchaseOrderLines).where(eq(purchaseOrderLines.id, lineId));
  refresh();
  return { ok: true, data: null };
}

export async function updateOrderDetails(
  poId: string,
  details: { note: string; expectedDate: string | null },
): Promise<ActionResult<null>> {
  if (!(await canDraft())) return NO_PERMISSION;
  const parsed = z
    .object({
      note: z.string().trim().max(1000),
      expectedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    })
    .safeParse(details);
  if (!parsed.success) return { ok: false, error: "Check the note and delivery date." };
  await db
    .update(purchaseOrders)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(purchaseOrders.id, poId));
  refresh();
  return { ok: true, data: null };
}

/** Marks a draft as sent (after emailing or calling it in). Empty lines are dropped. */
export async function markOrderSent(poId: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.sendOrders) return { ok: false, error: "Only a manager can send orders." };
  const check = await editableOrder(poId);
  if (!check.ok) return check;
  const lines = await db.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, poId));
  if (!lines.some((l) => l.packsOrdered > 0)) return { ok: false, error: "Add at least one item to the order." };
  await db.transaction(async (tx) => {
    const empty = lines.filter((l) => l.packsOrdered <= 0).map((l) => l.id);
    if (empty.length) await tx.delete(purchaseOrderLines).where(inArray(purchaseOrderLines.id, empty));
    await tx
      .update(purchaseOrders)
      .set({
        status: "sent",
        sentAt: new Date(),
        sentBy: user.name,
        updatedAt: new Date(),
      })
      .where(eq(purchaseOrders.id, poId));
  });
  refresh();
  return { ok: true, data: null };
}

export async function cancelOrder(poId: string): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, poId) });
  if (!po) return { ok: false, error: "This order no longer exists." };
  if (po.status === "draft" ? !user.can.draftOrders : !user.can.sendOrders) return NO_PERMISSION;
  if (po.status === "received") return { ok: false, error: "A received order can't be cancelled." };
  if (po.status === "draft") await db.delete(purchaseOrders).where(eq(purchaseOrders.id, poId));
  else {
    await db
      .update(purchaseOrders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(purchaseOrders.id, poId));
  }
  refresh();
  return { ok: true, data: null };
}

const receiveSchema = z.object({
  poId: z.uuid(),
  lines: z.array(
    z.object({
      lineId: z.uuid(),
      packsReceived: z.number().nonnegative().finite(),
      note: z.string().trim().max(300),
    }),
  ),
});

/** Records what actually arrived; received packs are added to on-hand stock. */
export async function receiveOrder(raw: unknown): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user.can.receiveOrders) return { ok: false, error: "You don't have permission to receive deliveries." };
  const parsed = receiveSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the quantities." };
  const { poId, lines } = parsed.data;
  const by = user.name;
  const po = await db.query.purchaseOrders.findFirst({ where: eq(purchaseOrders.id, poId) });
  if (!po) return { ok: false, error: "This order no longer exists." };
  if (po.status !== "sent") return { ok: false, error: "Only a sent order can be received." };

  await db.transaction(async (tx) => {
    for (const l of lines) {
      await tx
        .update(purchaseOrderLines)
        .set({ packsReceived: l.packsReceived, receivedNote: l.note })
        .where(and(eq(purchaseOrderLines.id, l.lineId), eq(purchaseOrderLines.poId, poId)));
    }
    await tx
      .update(purchaseOrders)
      .set({ status: "received", receivedAt: new Date(), receivedBy: by, updatedAt: new Date() })
      .where(eq(purchaseOrders.id, poId));
  });
  refresh();
  return { ok: true, data: null };
}
