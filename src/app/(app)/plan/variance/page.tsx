import { Tr } from "@/components/tr";
import { currencySymbol } from "@/core/currency";
import { getLocale, getT } from "@/i18n/server";
import { formatShopDate } from "@/core/playbook/time";
import { InfoTip } from "@/components/info-tip";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Card, cn, EmptyState, LinkButton } from "@/components/ui";
import { formatCount } from "@/core/inventory/format";
import { formatMoney } from "@/core/money";
import { getCompletedCounts, getVarianceReport } from "@/lib/reports/queries";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Variance" };

export default async function VariancePage({ searchParams }: PageProps<"/plan/variance">) {
  const t = await getT();
  const locale = await getLocale();
  await connection();
  const [params, loc] = await Promise.all([searchParams, getMainLocation()]);
  const counts = await getCompletedCounts(loc.id);

  if (counts.length < 2) {
    return (
      <EmptyState
        title={t("Two counts needed")}
        description={t("Variance compares two finished inventory counts. Finish another count, with sales imported for the days between.")}
        action={<LinkButton href="/stock/inventory"><Tr text={"Go to inventory"} /></LinkButton>}
      />
    );
  }

  // Default: the two most recent counts.
  const end = counts.find((c) => c.id === params.to) ?? counts[0];
  const older = counts.filter((c) => c.completedAt < end.completedAt);
  const start = older.find((c) => c.id === params.from) ?? older[0];
  if (!start) {
    return <EmptyState title={t("Pick an earlier count to compare with")} />;
  }
  const r = await getVarianceReport(loc.id, start, end);
  const label = (c: { date: string; completedBy: string }) =>
    `${formatShopDate(c.date, { year: true, locale })} · ${c.completedBy}`;

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm text-stone-600"><Tr text={"For each item counted both times: opening count + deliveries − waste − what sales should have used = what should be on the shelf. The difference from the closing count is variance: over-pouring, unlogged waste, miscounts or theft."} />{" "}<InfoTip id="plan.variance" />
      </p>

      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-700"><Tr text={"From count"} /></span>
          <select name="from" defaultValue={start.id} className="h-10 rounded-lg bg-white px-3 ring-1 ring-stone-300">
            {counts.slice(1).map((c) => (
              <option key={c.id} value={c.id}>
                {label(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-700"><Tr text={"To count"} /></span>
          <select name="to" defaultValue={end.id} className="h-10 rounded-lg bg-white px-3 ring-1 ring-stone-300">
            {counts.map((c) => (
              <option key={c.id} value={c.id}>
                {label(c)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="h-10 rounded-lg bg-white px-4 text-sm font-medium ring-1 ring-stone-300 hover:bg-stone-50"><Tr text={"Compare"} /></button>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-sm text-stone-500"><Tr text={"Missing stock"} /></p>
          <p className="mt-1 text-2xl font-semibold text-stone-900 tabular-nums">{formatMoney(-r.totalLoss)}</p>
          <p className="text-xs text-stone-500"><Tr text={"Less on the shelf than expected"} /></p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-stone-500"><Tr text={"Extra stock"} /></p>
          <p className="mt-1 text-2xl font-semibold text-stone-900 tabular-nums">{formatMoney(r.totalGain)}</p>
          <p className="text-xs text-stone-500"><Tr text={"Often a miscount or a recipe using less"} /></p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-stone-500"><Tr text={"Items compared"} /></p>
          <p className="mt-1 text-2xl font-semibold text-stone-900 tabular-nums">{r.rows.length}</p>
          <p className="text-xs text-stone-500">
            {r.unmatchedSales > 0 ? t("{n} unmatched items sold aren't included", { n: Math.round(r.unmatchedSales) }) : <Tr text={"All sales matched"} />}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-right text-xs text-stone-500">
                <th className="px-4 py-2 text-left font-medium"><Tr text={"Item"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"Opening"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"+ Received"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"− Waste"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"− Sold"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"Expected"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"Counted"} /></th>
                <th className="px-3 py-2 font-medium"><Tr text={"Variance"} /></th>
                <th className="px-4 py-2 font-medium">{currencySymbol()}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-right tabular-nums">
              {r.rows.map((row) => {
                const f = (q: number) => formatCount(q, row.countFactor, row.countUnit);
                const big = row.value !== null && row.value <= -5;
                return (
                  <tr key={row.itemId} className={cn(big && "bg-red-50/60")}>
                    <td className="px-4 py-2 text-left font-medium text-stone-900">{row.name}</td>
                    <td className="px-3 py-2 text-stone-600">{f(row.start)}</td>
                    <td className="px-3 py-2 text-stone-600">{row.received ? f(row.received) : "—"}</td>
                    <td className="px-3 py-2 text-stone-600">{row.wasted ? f(row.wasted) : "—"}</td>
                    <td className="px-3 py-2 text-stone-600">{row.used ? f(row.used) : "—"}</td>
                    <td className="px-3 py-2">{f(Math.max(0, row.expected))}</td>
                    <td className="px-3 py-2">{f(row.actual)}</td>
                    <td className={cn("px-3 py-2 font-medium", row.variance < 0 ? "text-red-700" : "text-stone-700")}>
                      {row.variance > 0 ? "+" : ""}
                      {f(row.variance)}
                    </td>
                    <td className={cn("px-4 py-2 font-semibold", (row.value ?? 0) < 0 ? "text-red-700" : "text-stone-700")}>
                      {row.value === null ? "—" : formatMoney(row.value)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {r.skipped.length > 0 && (
        <p className="text-xs text-stone-500"><Tr text={"Not compared (counted only once):"} />{" "}{r.skipped.join(", ")}.
        </p>
      )}
      <p className="text-xs text-stone-500"><Tr text={"Sales on a count's own date are treated as before that count. Compare counts taken at the same time of day for the cleanest numbers."} /></p>
    </div>
  );
}
