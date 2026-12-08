import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { getLocale, getT } from "@/i18n/server";
import { formatMoney } from "@/core/money";
import { getOrder } from "@/lib/ordering/queries";
import { formatShopDate } from "@/core/playbook/time";
import { formatNumber } from "@/core/recipes/format";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Order sheet" };

export default async function OrderSheet({ params }: PageProps<"/print/orders/[id]">) {
  const [{ id }, user, shop, t, locale] = await Promise.all([params, getCurrentUser(), getMainLocation(), getT(), getLocale()]);
  if (!(user.can.draftOrders || user.can.seeCosts)) redirect("/?denied=1");
  const order = await getOrder(id, shop.name);
  if (!order) notFound();
  const lines = order.lines.filter((l) => l.packsOrdered > 0);
  const total = lines.reduce((s, l) => s + l.packsOrdered * l.packPrice, 0);
  const showCosts = user.canSeeCosts;
  const v = order.vendor;

  return (
    <>
      <PrintToolbar title={t("Order sheet")} note={v.name} />
      <div className="mx-auto max-w-3xl px-6 pb-12 print:max-w-none print:px-0">
        <header className="mb-6 flex justify-between gap-6 border-b-2 border-stone-900 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{t("Order from")}</p>
            <h1 className="text-2xl font-bold">{shop.name}</h1>
            {v.accountNumber && (
              <p>
                {t("Account")}: {v.accountNumber}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{t("To")}</p>
            <p className="text-lg font-semibold">{v.name}</p>
            {v.repName && <p>{v.repName}</p>}
            {v.phone && <p>{v.phone}</p>}
            {v.email && <p>{v.email}</p>}
          </div>
        </header>
        <dl className="mb-6 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">{t("Order date")}</dt>
            <dd className="font-medium">{formatShopDate(order.orderDate, { year: true, locale })}</dd>
          </div>
          {order.expectedDate && (
            <div>
              <dt className="text-stone-500">{t("Delivery")}</dt>
              <dd className="font-medium">{formatShopDate(order.expectedDate, { year: true, locale })}</dd>
            </div>
          )}
          <div>
            <dt className="text-stone-500">{t("Lines")}</dt>
            <dd className="font-medium">{lines.length}</dd>
          </div>
        </dl>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-stone-900 text-left">
              <th className="py-1 pr-2">{t("SKU")}</th>
              <th className="py-1 pr-2">{t("Item")}</th>
              <th className="py-1 pr-2">{t("Pack")}</th>
              <th className="py-1 pr-2 text-right">{t("Qty")}</th>
              {showCosts && <th className="py-1 pr-2 text-right">{t("Price")}</th>}
              {showCosts && <th className="py-1 text-right">{t("Total")}</th>}
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-stone-200">
                <td className="py-1.5 pr-2 font-mono text-xs">{l.sku}</td>
                <td className="py-1.5 pr-2">{l.itemName}</td>
                <td className="py-1.5 pr-2 text-stone-600">{l.packDescription}</td>
                <td className="py-1.5 pr-2 text-right text-base font-semibold tabular-nums">{formatNumber(l.packsOrdered)}</td>
                {showCosts && <td className="py-1.5 pr-2 text-right tabular-nums">{formatMoney(l.packPrice)}</td>}
                {showCosts && <td className="py-1.5 text-right tabular-nums">{formatMoney(l.packsOrdered * l.packPrice)}</td>}
              </tr>
            ))}
          </tbody>
          {showCosts && (
            <tfoot>
              <tr>
                <td colSpan={5} className="pt-2 pr-2 text-right font-semibold">
                  {t("Estimated total")}
                </td>
                <td className="pt-2 text-right font-semibold tabular-nums">{formatMoney(total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
        {order.note && (
          <p className="mt-6 rounded border border-stone-300 p-3 text-sm">
            <span className="font-semibold">{t("Note")}: </span>
            {order.note}
          </p>
        )}
        <footer className="mt-12 grid grid-cols-2 gap-8 text-sm">
          <p>{t("Ordered by")}: ______________________</p>
          <p>{t("Received by")}: ______________________</p>
        </footer>
      </div>
    </>
  );
}
