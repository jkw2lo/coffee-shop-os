import { InfoTip } from "@/components/info-tip";
import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/print-button";
import { Badge, Card, cn, EmptyState, Skeleton } from "@/components/ui";
import { formatReading } from "@/lib/playbook/format";
import { getReadings, getRunSummaries } from "@/lib/playbook/queries";
import { addDays, formatShopDate, shopNow } from "@/lib/playbook/time";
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

function time(ms: number) {
  return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

async function Logs() {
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
        <p className="text-sm text-stone-600">
          The last {DAYS} days: {formatShopDate(from, { year: true })} to{" "}
          {formatShopDate(today, { year: true })}. <InfoTip id="playbook.logs" />
          {flagged > 0 && (
            <span className="ml-1 font-medium text-red-700">
              {flagged} reading{flagged > 1 ? "s" : ""} out of range.
            </span>
          )}
        </p>
        <PrintButton label="Print for inspection" />
      </div>

      <section>
        <h2 className="mb-3 font-semibold text-stone-900">Temperature & readings log</h2>
        {readings.length === 0 ? (
          <EmptyState title="No readings yet" description="Readings recorded on checklists appear here." />
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">What</th>
                  <th className="px-3 py-2 text-right font-medium">Reading</th>
                  <th className="px-3 py-2 font-medium">Limits</th>
                  <th className="px-3 py-2 font-medium">By</th>
                  <th className="px-4 py-2 font-medium">Action taken</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {readings.map((r, i) => (
                  <tr key={`${r.runId}-${i}`} className={cn(r.outOfRange && "bg-red-50/70")}>
                    <td className="px-4 py-2 whitespace-nowrap text-stone-600">
                      {formatShopDate(r.date)}
                      <span className="block text-xs text-stone-400">{time(r.recordedAt)}</span>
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
        <h2 className="mb-3 font-semibold text-stone-900">Checklist history</h2>
        {runs.length === 0 ? (
          <EmptyState title="No checklists run yet" />
        ) : (
          <div className="space-y-4">
            {[...byDate].map(([date, list]) => (
              <Card key={date} className="overflow-hidden">
                <h3 className="border-b border-stone-100 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700">
                  {formatShopDate(date, { year: true })}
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
                          <Badge tone="red">
                            {r.outOfRange.length} out of range
                          </Badge>
                        )}
                        {r.completedAt ? (
                          <span className="text-stone-600">
                            Signed off by {r.completedBy} at {time(r.completedAt)}
                          </span>
                        ) : (
                          <Badge tone="amber">
                            Not signed off · {r.doneCount}/{r.totalCount}
                          </Badge>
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
