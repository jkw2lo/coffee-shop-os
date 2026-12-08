import { GuideTip } from "@/components/guide-tip/guide-tip";
import { getLocale } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderSchedule } from "@/components/ordering/order-schedule";
import { OrderStatusBadge } from "@/components/ordering/order-status";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { formatMoney } from "@/core/money";
import { getOrders, getOrderSchedule } from "@/lib/ordering/queries";
import { formatShopDate, shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const locale = await getLocale();
  const t = await getT();
  await connection();
  const loc = await getMainLocation();
  const now = shopNow(loc.timezone);
  const [schedule, orders, user] = await Promise.all([
    getOrderSchedule(loc.id, now),
    getOrders(loc.id),
    getCurrentUser(),
  ]);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section>
        <h2 className="mb-1 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Order schedule"} />{" "}<InfoTip id="stock.orders" /></h2>
        <p className="mb-3 text-sm text-stone-500"><Tr text={"From each vendor's order days and cutoff. New orders start with everything below par."} /></p>
        {schedule.length === 0 ? (
          <EmptyState title={t("No vendors yet")} description={t("Add vendors with their order days.")} />
        ) : (
          <OrderSchedule rows={schedule} canDraft={user.can.draftOrders} />
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Orders"} /></h2>
        {orders.length === 0 ? (
          <EmptyState title={t("No orders yet")} />
        ) : (
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/stock/orders/${o.id}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm hover:bg-stone-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-stone-900">{o.vendorName}</span>
                    <span className="block text-stone-500">{o.lineCount === 1 ? <Tr text={"{orderDate} · {lineCount} item"} vars={{ orderDate: formatShopDate(o.orderDate, { locale }), lineCount: o.lineCount }} /> : <Tr text={"{orderDate} · {lineCount} items"} vars={{ orderDate: formatShopDate(o.orderDate, { locale }), lineCount: o.lineCount }} />}
                      {o.expectedDate && o.status === "sent" && ` · ${t("due {date}", { date: formatShopDate(o.expectedDate, { locale }) })}`}
                    </span>
                  </span>
                  {o.shortCount > 0 && <Badge tone="red"><Tr text={"{shortCount} short"} vars={{ shortCount: o.shortCount }} /></Badge>}
                  <OrderStatusBadge status={o.status} />
                  {user.canSeeCosts && (
                    <span className="w-20 text-right font-medium tabular-nums">{formatMoney(o.total)}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <GuideTip id="orders" />
    </div>
  );
}
