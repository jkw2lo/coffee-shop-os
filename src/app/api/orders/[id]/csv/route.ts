import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { getLocale } from "@/i18n/server";
import { translator } from "@/i18n/translate";
import { toCsv } from "@/core/data/csv";
import { getOrder } from "@/lib/ordering/queries";
import { getMainLocation } from "@/lib/shop";

/** One order as a spreadsheet, for vendors who take orders that way. */
export async function GET(_request: Request, ctx: RouteContext<"/api/orders/[id]/csv">) {
  const user = await getSessionUser();
  const can = user ? capabilitiesFor(user.role) : null;
  if (!can || !(can.draftOrders || can.seeCosts)) return new Response("Not found", { status: 404 });
  const [{ id }, shop, locale] = await Promise.all([ctx.params, getMainLocation(), getLocale()]);
  const order = await getOrder(id, shop.name);
  if (!order) return new Response("Not found", { status: 404 });
  const t = translator(locale);
  const columns = [
    { key: "sku", label: "SKU" },
    { key: "item", label: "Item" },
    { key: "pack", label: "Pack" },
    { key: "qty", label: "Qty", type: "number" as const },
    ...(can.seeCosts
      ? [
          { key: "price", label: "Price", type: "money" as const },
          { key: "total", label: "Total", type: "money" as const },
        ]
      : []),
  ];
  const rows = order.lines
    .filter((l) => l.packsOrdered > 0)
    .map((l) => ({
      sku: l.sku,
      item: l.itemName,
      pack: l.packDescription,
      qty: l.packsOrdered,
      price: l.packPrice,
      total: Math.round(l.packsOrdered * l.packPrice * 100) / 100,
    }));
  const csv = toCsv(columns.map((c) => ({ ...c, header: t(c.label) })), rows, {
    timeZone: shop.timezone,
    yes: t("yes"),
    no: t("no"),
  });
  const vendor = order.vendor.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="order-${vendor || "vendor"}-${order.orderDate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
