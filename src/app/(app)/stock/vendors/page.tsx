import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { Clock, Mail, Phone, Plus, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, LinkButton } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { formatDays, formatTime } from "@/core/stock/format";
import { getVendorList } from "@/lib/stock/queries";

export const metadata: Metadata = { title: "Vendors" };

export default async function VendorsPage() {
  const t = await getT();
  const [vendors, user] = await Promise.all([getVendorList(), getCurrentUser()]);
  const active = vendors.filter((v) => !v.archived);
  const archived = vendors.filter((v) => v.archived);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Who you buy from, how to reach them, and when to order."} />{" "}<InfoTip id="stock.vendors" />
        </p>
        {user.canManageStock && (
          <LinkButton href="/stock/vendors/new" variant="primary" className="shrink-0">
            <Plus className="size-4" />{" "}<Tr text={"New vendor"} /></LinkButton>
        )}
      </div>

      {active.length === 0 ? (
        <EmptyState
          title={t("No vendors yet")}
          description={t("Add the companies you order from, with their reps and order days.")}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {active.map((v) => (
            <div
              key={v.id}
              className="relative flex flex-col rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:ring-brand-300"
            >
              <Link
                href={`/stock/vendors/${v.id}`}
                className="font-semibold text-stone-900 after:absolute after:inset-0 hover:text-brand-800"
              >
                {v.name}
              </Link>
              {v.repName && <p className="text-sm text-stone-500">{v.repName}</p>}
              <div className="mt-3 space-y-1.5 text-sm text-stone-600">
                {v.orderDays.length > 0 && (
                  <p className="flex items-center gap-2">
                    <Clock className="size-4 shrink-0 text-stone-400" /><Tr text={"Order {orderDays}"} vars={{ orderDays: formatDays(v.orderDays, t) }} />{v.cutoffTime && ` ${t("by {time}", { time: formatTime(v.cutoffTime, t) })}`}
                  </p>
                )}
                {v.deliveryDays.length > 0 && (
                  <p className="flex items-center gap-2">
                    <Truck className="size-4 shrink-0 text-stone-400" /><Tr text={"Delivers {deliveryDays}"} vars={{ deliveryDays: formatDays(v.deliveryDays, t) }} /></p>
                )}
              </div>
              <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 pt-4">
                {v.phone && (
                  <a
                    href={`tel:${v.phone}`}
                    className="flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200"
                  >
                    <Phone className="size-3.5" />{" "}<Tr text={"Call"} /></a>
                )}
                {v.email && (
                  <a
                    href={`mailto:${v.email}`}
                    className="flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-200"
                  >
                    <Mail className="size-3.5" />{" "}<Tr text={"Email"} /></a>
                )}
                <Badge className="ml-auto">{v.itemCount === 1 ? <Tr text={"{itemCount} item"} vars={{ itemCount: v.itemCount }} /> : <Tr text={"{itemCount} items"} vars={{ itemCount: v.itemCount }} />}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-medium text-stone-600"><Tr text={"Archived vendors ({length})"} vars={{ length: archived.length }} /></summary>
          <ul className="mt-2 space-y-1">
            {archived.map((v) => (
              <li key={v.id}>
                <Link
                  href={`/stock/vendors/${v.id}`}
                  className="text-sm text-stone-600 hover:underline"
                >
                  {v.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
