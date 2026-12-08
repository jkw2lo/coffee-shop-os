import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ChevronRight, ExternalLink, Mail, Pencil, Phone, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { VendorArchiveButton } from "@/components/stock/vendor-archive-button";
import { Badge, Card, LinkButton, Skeleton } from "@/components/ui";
import { describePack, formatMoney, packUnitPrice } from "@/core/money";
import { getCurrentUser } from "@/lib/session";
import { formatDays, formatTime } from "@/core/stock/format";
import { getVendor } from "@/lib/stock/queries";

export default function VendorPage({ params }: PageProps<"/stock/vendors/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48" />
        </div>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-stone-500">{label}</dt>
      <dd className="text-right text-stone-900">{children}</dd>
    </div>
  );
}

async function Loader({ params }: Pick<PageProps<"/stock/vendors/[id]">, "params">) {
  const t = await getT();
  const { id } = await params;
  const [v, user] = await Promise.all([getVendor(id), getCurrentUser()]);
  if (!v) notFound();
  const none = <span className="text-stone-400">—</span>;

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/stock/vendors" className="hover:text-stone-800"><Tr text={"Vendors"} /></Link>
        <ChevronRight className="size-4" />
        <span className="truncate">{v.name}</span>
      </nav>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {v.archived && <Badge className="mb-1.5"><Tr text={"Archived"} /></Badge>}
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{v.name}</h2>
          {v.repName && <p className="text-stone-500"><Tr text={"Rep: {repName}"} vars={{ repName: v.repName }} /></p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {v.phone && (
              <a
                href={`tel:${v.phone}`}
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
              >
                <Phone className="size-4" /> {v.phone}
              </a>
            )}
            {v.email && (
              <a
                href={`mailto:${v.email}`}
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
              >
                <Mail className="size-4" /> {v.email}
              </a>
            )}
            {v.website && (
              <a
                href={v.website}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
              >
                <ExternalLink className="size-4" />{" "}<Tr text={"Ordering site"} /></a>
            )}
          </div>
        </div>
        {user.canManageStock && (
          <div className="flex gap-2">
            <LinkButton href={`/stock/vendors/${v.id}/edit`} variant="secondary">
              <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
            <VendorArchiveButton id={v.id} archived={v.archived} />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <h3 className="border-b border-stone-100 px-5 py-3 font-semibold text-stone-900"><Tr text={"Items from {name} ({length})"} vars={{ name: v.name, length: v.items.length }} /></h3>
            {v.items.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-500"><Tr text={"No items yet. Open an item and use “Add vendor” to add this vendor's price."} /></p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                      <th className="px-5 py-2 font-medium"><Tr text={"Item"} /></th>
                      <th className="px-3 py-2 font-medium"><Tr text={"Pack"} /></th>
                      {user.canSeeCosts && (
                        <>
                          <th className="px-3 py-2 text-right font-medium"><Tr text={"Price"} /></th>
                          <th className="px-5 py-2 text-right font-medium"><Tr text={"Unit price"} /></th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {v.items.map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-2.5">
                          <Link
                            href={`/stock/items/${p.itemId}`}
                            className="font-medium text-stone-900 hover:text-brand-800 hover:underline"
                          >
                            {p.itemName}
                          </Link>
                          {p.preferred && (
                            <Star
                              className="ml-1.5 inline size-3.5 fill-brand-500 text-brand-500"
                              aria-label={t("Preferred vendor for this item")}
                            />
                          )}
                          {p.sku && (
                            <span className="ml-2 font-mono text-xs text-stone-400">#{p.sku}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-stone-600">{describePack(p)}</td>
                        {user.canSeeCosts && (
                          <>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {formatMoney(p.packPrice)}
                            </td>
                            <td className="px-5 py-2.5 text-right whitespace-nowrap text-stone-600 tabular-nums">
                              {packUnitPrice(p)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          {v.notes && (
            <Card className="p-5">
              <h3 className="mb-1.5 text-sm font-semibold text-stone-900"><Tr text={"Notes"} /></h3>
              <p className="text-sm whitespace-pre-line text-stone-700">{v.notes}</p>
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card className="px-5 py-3">
            <h3 className="py-1 text-sm font-semibold text-stone-900"><Tr text={"Ordering"} /></h3>
            <dl className="divide-y divide-stone-100">
              <Row label={t("Order days")}>{v.orderDays.length ? formatDays(v.orderDays, t) : none}</Row>
              <Row label={t("Cutoff")}>{v.cutoffTime ? formatTime(v.cutoffTime, t) : none}</Row>
              <Row label={t("Delivery days")}>
                {v.deliveryDays.length ? formatDays(v.deliveryDays, t) : none}
              </Row>
              <Row label={t("Minimum order")}>
                {v.minimumOrder !== null ? formatMoney(v.minimumOrder) : none}
              </Row>
              <Row label={t("Payment terms")}>{v.paymentTerms || none}</Row>
              <Row label={t("Account #")}>
                {v.accountNumber ? <span className="font-mono">{v.accountNumber}</span> : none}
              </Row>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
