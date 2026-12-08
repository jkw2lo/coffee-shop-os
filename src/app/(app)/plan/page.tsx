import { getLocale } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { AlertTriangle, ArrowRight, FileUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DailySalesChart } from "@/components/reports/daily-sales-chart";
import { Card, cn, EmptyState, LinkButton } from "@/components/ui";
import { formatMoney, formatPercent } from "@/core/money";
import { addDays, formatShopDate, shopNow } from "@/core/playbook/time";
import { getSalesReport } from "@/lib/reports/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Plan" };

const RANGES = [7, 14, 30] as const;

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-stone-900 tabular-nums">{value}</p>
      {note && <p className="mt-0.5 text-xs text-stone-500">{note}</p>}
    </Card>
  );
}

export default async function PlanOverviewPage({ searchParams }: PageProps<"/plan">) {
  const locale = await getLocale();
  const t = await getT();
  await connection();
  const [{ days: daysParam }, loc, user] = await Promise.all([searchParams, getMainLocation(), getCurrentUser()]);
  const days = RANGES.find((r) => String(r) === daysParam) ?? 7;
  const today = shopNow(loc.timezone).date;
  const from = addDays(today, -(days - 1));
  const r = await getSalesReport(loc.id, loc.timezone, from, today);
  const costPct = r.matchedNetSales > 0 ? r.theoreticalCost / r.matchedNetSales : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"{from} to {to}"} vars={{ from: formatShopDate(from, { locale }), to: formatShopDate(today, { year: true, locale }) }} /> <InfoTip id="plan.overview" />
        </p>
        <div className="flex gap-1 rounded-lg bg-stone-200/60 p-1">
          {RANGES.map((d) => (
            <Link
              key={d}
              href={`/plan?days=${d}`}
              aria-current={d === days ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                d === days ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900",
              )}
            ><Tr text={"{d} days"} vars={{ d }} /></Link>
          ))}
        </div>
      </div>

      {r.netSales === 0 && r.unitsSold === 0 ? (
        <EmptyState
          title={t("No sales in this period")}
          description={t("Import an item sales export from your POS to see sales, food cost and variance.")}
          action={
            user.can.importSales ? (
              <LinkButton href="/plan/sales" variant="primary">
                <FileUp className="size-4" />{" "}<Tr text={"Import sales"} /></LinkButton>
            ) : undefined
          }
        />
      ) : (
        <>
          {r.unmatchedItems > 0 && (
            <Link
              href="/plan/sales"
              className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100/70"
            >
              <AlertTriangle className="size-4 shrink-0" />{r.unmatchedItems === 1 ? <Tr text={"{n} POS item isn't matched to a recipe ({amount} of sales), so it's left out of food cost and stock."} vars={{ n: r.unmatchedItems, amount: formatMoney(r.unmatchedNetSales) }} /> : <Tr text={"{n} POS items aren't matched to a recipe ({amount} of sales), so they're left out of food cost and stock."} vars={{ n: r.unmatchedItems, amount: formatMoney(r.unmatchedNetSales) }} />}<span className="ml-auto flex items-center gap-1 font-medium"><Tr text={"Match them"} />{" "}<ArrowRight className="size-4" />
              </span>
            </Link>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t("Net sales")} value={formatMoney(r.netSales)} note={t("{unitsSold} items sold", { unitsSold: Math.round(r.unitsSold) })} />
            <Stat
              label={t("Food & packaging cost")}
              value={costPct === null ? "—" : formatPercent(costPct, 1)}
              note={t(r.costComplete ? "{amount} by recipe" : "{amount} by recipe (some prices missing)", { amount: formatMoney(r.theoreticalCost) })}
            />
            <Stat
              label={t("Waste")}
              value={formatMoney(r.wasteValue)}
              note={r.netSales > 0 ? t("{percent} of sales", { percent: formatPercent(r.wasteValue / r.netSales, 1) }) : undefined}
            />
            <Stat label={t("Deliveries received")} value={formatMoney(r.purchases)} note={t("At order prices")} />
          </div>

          <Card className="p-5">
            <DailySalesChart days={r.daily} />
          </Card>

          <Card className="overflow-hidden">
            <h2 className="border-b border-stone-100 px-5 py-3 font-semibold text-stone-900"><Tr text={"Top sellers"} /></h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                    <th className="px-5 py-2 font-medium"><Tr text={"Item"} /></th>
                    <th className="px-3 py-2 text-right font-medium"><Tr text={"Sold"} /></th>
                    <th className="px-3 py-2 text-right font-medium"><Tr text={"Net sales"} /></th>
                    <th className="px-3 py-2 text-right font-medium"><Tr text={"Cost"} /></th>
                    <th className="px-5 py-2 text-right font-medium"><Tr text={"Cost %"} /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {r.top.slice(0, 15).map((t) => (
                    <tr key={t.key}>
                      <td className="px-5 py-2 text-stone-900">{t.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{Math.round(t.units)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(t.netSales)}</td>
                      <td className="px-3 py-2 text-right text-stone-600 tabular-nums">{formatMoney(t.cost)}</td>
                      <td className="px-5 py-2 text-right font-medium tabular-nums">
                        {t.cost !== null && t.netSales > 0 ? formatPercent(t.cost / t.netSales, 1) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="text-xs text-stone-500"><Tr text={"Cost is what each item should cost to make from its recipe at current prices. The variance report shows how actual use compares."} /></p>
        </>
      )}
    </div>
  );
}
