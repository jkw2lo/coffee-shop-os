import { getT } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { OrderSchedule } from "@/components/ordering/order-schedule";
import { Badge, Card } from "@/components/ui";
import { loadStockRows } from "@/lib/inventory/data";
import { formatCount, STATUS_LABEL, STATUS_TONE } from "@/lib/inventory/format";
import { getOrderSchedule } from "@/lib/ordering/queries";
import { shopNow } from "@/lib/playbook/time";
import { getMainLocation } from "@/lib/shop";
import { getCurrentUser } from "@/lib/session";
import { InfoTip } from "@/components/info-tip";
import { TodaySection } from "@/components/today/today-section";

/** Vendors to order from today. */
export async function TodayOrders() {
  await connection();
  const loc = await getMainLocation();
  const [rows, user] = await Promise.all([getOrderSchedule(loc.id, shopNow(loc.timezone)), getCurrentUser()]);
  // Only vendors that need something today; the full schedule lives under Stock.
  const due = rows.filter((r) => r.isToday || r.missedToday || r.openOrder?.status === "draft");
  if (due.length === 0) return null;
  return (
    <TodaySection id="orders" title={<Tr text={"Orders due"} />} info={<InfoTip id="today.orders" />} link={{ href: "/stock/orders", label: <Tr text={"Orders"} /> }}>
      <OrderSchedule rows={due} compact canDraft={user.can.draftOrders} />
    </TodaySection>
  );
}

/** Items below par or out, worst first. */
export async function TodayLowStock() {
  const t = await getT();
  await connection();
  const loc = await getMainLocation();
  const rows = (await loadStockRows(loc.id)).filter(
    (r) => r.tracked && (r.status === "out" || r.status === "low"),
  );
  rows.sort(
    (a, b) =>
      Number(b.status === "out") - Number(a.status === "out") ||
      (a.onHandBase ?? 0) / ((a.parLevel ?? 1) * a.countFactor) -
        (b.onHandBase ?? 0) / ((b.parLevel ?? 1) * b.countFactor),
  );
  if (rows.length === 0) return null;
  return (
    <TodaySection id="stock" title={<Tr text={"Low stock"} />} info={<InfoTip id="today.lowStock" />}>
    <Card className="divide-y divide-stone-100">
      {rows.slice(0, 6).map((r) => (
        <div key={r.itemId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
          <span className="min-w-0">
            <span className="block truncate font-medium text-stone-900">{r.name}</span>
            <span className="text-xs text-stone-500"><Tr text={"{countUnit} of {parLevel} par"} vars={{ countUnit: formatCount(r.onHandBase, r.countFactor, r.countUnit), parLevel: r.parLevel }} />{r.costPack && ` · ${r.costPack.vendorName}`}
            </span>
          </span>
          <Badge tone={STATUS_TONE[r.status]}><Tr text={STATUS_LABEL[r.status]} /></Badge>
        </div>
      ))}
      <Link
        href="/stock/inventory"
        className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-stone-50"
      >
        {rows.length > 6 ? t("{n} more below par", { n: rows.length - 6 }) : <Tr text={"Inventory"} />}
        <ArrowRight className="size-4" />
      </Link>
    </Card>
    </TodaySection>
  );
}
