import { InfoTip } from "@/components/info-tip";
import { AlertTriangle, ArrowRight, FileUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DailySalesChart } from "@/components/reports/daily-sales-chart";
import { Card, cn, EmptyState, LinkButton } from "@/components/ui";
import { formatMoney, formatPercent } from "@/lib/money";
import { addDays, formatShopDate, shopNow } from "@/lib/playbook/time";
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
        <p className="text-sm text-stone-600">
          {formatShopDate(from)} to {formatShopDate(today, { year: true })} <InfoTip id="plan.overview" />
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
            >
              {d} days
            </Link>
          ))}
        </div>
      </div>

      {r.netSales === 0 && r.unitsSold === 0 ? (
        <EmptyState
          title="No sales in this period"
          description="Import an item sales export from your POS to see sales, food cost and variance."
          action={
            user.can.importSales ? (
              <LinkButton href="/plan/sales" variant="primary">
                <FileUp className="size-4" /> Import sales
              </LinkButton>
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
              <AlertTriangle className="size-4 shrink-0" />
              {r.unmatchedItems} POS item{r.unmatchedItems > 1 ? "s aren't" : " isn't"} matched to a recipe (
              {formatMoney(r.unmatchedNetSales)} of sales), so they&apos;re left out of food cost and stock.
              <span className="ml-auto flex items-center gap-1 font-medium">
                Match them <ArrowRight className="size-4" />
              </span>
            </Link>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Net sales" value={formatMoney(r.netSales)} note={`${Math.round(r.unitsSold)} items sold`} />
            <Stat
              label="Food & packaging cost"
              value={costPct === null ? "—" : formatPercent(costPct, 1)}
              note={`${formatMoney(r.theoreticalCost)} by recipe${r.costComplete ? "" : " (some prices missing)"}`}
            />
            <Stat
              label="Waste"
              value={formatMoney(r.wasteValue)}
              note={r.netSales > 0 ? `${formatPercent(r.wasteValue / r.netSales, 1)} of sales` : undefined}
            />
            <Stat label="Deliveries received" value={formatMoney(r.purchases)} note="At order prices" />
          </div>

          <Card className="p-5">
            <DailySalesChart days={r.daily} />
          </Card>

          <Card className="overflow-hidden">
            <h2 className="border-b border-stone-100 px-5 py-3 font-semibold text-stone-900">Top sellers</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                    <th className="px-5 py-2 font-medium">Item</th>
                    <th className="px-3 py-2 text-right font-medium">Sold</th>
                    <th className="px-3 py-2 text-right font-medium">Net sales</th>
                    <th className="px-3 py-2 text-right font-medium">Cost</th>
                    <th className="px-5 py-2 text-right font-medium">Cost %</th>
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
          <p className="text-xs text-stone-500">
            Cost is what each item should cost to make from its recipe at current prices. The
            variance report shows how actual use compares.
          </p>
        </>
      )}
    </div>
  );
}
