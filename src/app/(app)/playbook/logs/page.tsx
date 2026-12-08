import { LocalDate, ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { getLocale, getT } from "@/i18n/server";
import { formatTime } from "@/i18n/translate";
import { InfoTip } from "@/components/info-tip";
import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/print-button";
import { Badge, Card, cn, EmptyState, Skeleton } from "@/components/ui";
import { formatReading } from "@/core/playbook/format";
import { getReadings, getRunSummaries } from "@/lib/playbook/queries";
import { addDays, shopNow } from "@/core/playbook/time";
import { getShopTimezone } from "@/lib/shop";

export const metadata: Metadata = { title: "Logs" };

const DAYS = 30;

export default function LogsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      }
    >
      <Logs />
    </Suspense>
  );
}


async function Logs() {
  const t = await getT();
  const locale = await getLocale();
  await connection();
  const today = shopNow(await getShopTimezone()).date;
  const from = addDays(today, -(DAYS - 1));
  const [runs, readings] = await Promise.all([
    getRunSummaries({ fromDate: from }),
    getReadings(from),
  ]);
  const flagged = readings.filter((r) => r.outOfRange).length;

  const byDate = new Map<string, typeof runs>();
  for (const r of runs) byDate.set(r.date, [...(byDate.get(r.date) ?? []), r]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"The last {DAYS} days:"} vars={{ DAYS }} />{" "}<ShopDate date={from} year />{" "}<Tr text={"to"} />{" "}
          <ShopDate date={today} year />. <InfoTip id="playbook.logs" />
          {flagged > 0 && (
            <span className="ml-1 font-medium text-red-700">{flagged > 1 ? <Tr text={"{flagged} readings"} vars={{ flagged }} /> : <Tr text={"{flagged} reading"} vars={{ flagged }} />}{" "}<Tr text={"out of range."} /></span>
          )}
        </p>
        <PrintButton label={t("Print for inspection")} />
      </div>

      <section>
        <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Temperature & readings log"} /></h2>
        {readings.length === 0 ? (
          <EmptyState title={t("No readings yet")} description={t("Readings recorded on checklists appear here.")} />
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                  <th className="px-4 py-2 font-medium"><Tr text={"Date"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"What"} /></th>
                  <th className="px-3 py-2 text-right font-medium"><Tr text={"Reading"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"Limits"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"By"} /></th>
                  <th className="px-4 py-2 font-medium"><Tr text={"Action taken"} /></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {readings.map((r, i) => (
                  <tr key={`${r.runId}-${i}`} className={cn(r.outOfRange && "bg-red-50/70")}>
                    <td className="px-4 py-2 whitespace-nowrap text-stone-600">
                      <ShopDate date={r.date} />
                      <span className="block text-xs text-stone-400"><LocalDate value={r.recordedAt} kind="time" /></span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-stone-900">{r.label}</span>
                      <span className="block text-xs text-stone-400">{r.checklistName}</span>
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-semibold whitespace-nowrap tabular-nums",
                        r.outOfRange ? "text-red-700" : "text-stone-900",
                      )}
                    >
                      {r.outOfRange && <AlertTriangle className="mr-1 inline size-3.5" />}
                      {formatReading(r.value, r.unit)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-stone-500">
                      {r.min !== null && r.max !== null
                        ? `${formatReading(r.min, r.unit)}–${formatReading(r.max, r.unit)}`
                        : r.max !== null
                          ? `≤ ${formatReading(r.max, r.unit)}`
                          : r.min !== null
                            ? `≥ ${formatReading(r.min, r.unit)}`
                            : ""}
                    </td>
                    <td className="px-3 py-2 text-stone-600">{r.recordedBy}</td>
                    <td className="px-4 py-2 text-stone-700">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Checklist history"} /></h2>
        {runs.length === 0 ? (
          <EmptyState title={t("No checklists run yet")} />
        ) : (
          <div className="space-y-4">
            {[...byDate].map(([date, list]) => (
              <Card key={date} className="overflow-hidden">
                <h3 className="border-b border-stone-100 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700">
                  <ShopDate date={date} year />
                </h3>
                <ul className="divide-y divide-stone-100">
                  {list.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/playbook/runs/${r.id}`}
                        className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm hover:bg-stone-50"
                      >
                        <span className="min-w-32 flex-1 font-medium text-stone-900">
                          {r.checklistName}
                        </span>
                        {r.outOfRange.length > 0 && (
                          <Badge tone="red"><Tr text={"{length} out of range"} vars={{ length: r.outOfRange.length }} /></Badge>
                        )}
                        {r.completedAt ? (
                          <span className="text-stone-600"><Tr text={"Signed off by {completedBy} at {completedAt}"} vars={{ completedBy: r.completedBy, completedAt: formatTime(locale, r.completedAt) }} /></span>
                        ) : (
                          <Badge tone="amber"><Tr text={"Not signed off · {doneCount}/{totalCount}"} vars={{ doneCount: r.doneCount, totalCount: r.totalCount }} /></Badge>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
