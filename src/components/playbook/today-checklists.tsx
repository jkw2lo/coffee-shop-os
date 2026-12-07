import { InfoTip } from "@/components/info-tip";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Card, cn, LinkButton } from "@/components/ui";
import { describeSchedule } from "@/lib/playbook/format";
import { getChecklists, getRunSummaries } from "@/lib/playbook/queries";
import { checklistStatus, formatShopDate, shopNow } from "@/lib/playbook/time";
import { getShopTimezone } from "@/lib/shop";
import { formatTime } from "@/lib/stock/format";
import { RunStatusBadge } from "./run-status";
import { StartRunButton } from "./start-run-button";

/**
 * Checklists due today in the shop's timezone, with live progress.
 * Renders at request time: it depends on the clock and on fresh runs.
 */
export async function TodayChecklists({ compact = false }: { compact?: boolean }) {
  await connection();
  const now = shopNow(await getShopTimezone());
  const [all, runs] = await Promise.all([
    getChecklists(),
    getRunSummaries({ fromDate: now.date }),
  ]);
  const todays = all.filter((c) => !c.archived && c.days.includes(now.weekday));
  const runByChecklist = new Map(
    runs.filter((r) => r.date === now.date).map((r) => [r.checklistId, r]),
  );

  if (todays.length === 0) {
    return (
      <Card className="p-5 text-sm text-stone-500">
        No checklists scheduled for today.{" "}
        <Link href="/playbook/checklists" className="font-medium text-brand-700 hover:underline">
          Set one up
        </Link>
      </Card>
    );
  }

  const rows = todays.map((c) => {
    const run = runByChecklist.get(c.id) ?? null;
    const status = checklistStatus(c, run && { completed: run.completedAt !== null }, now.minutes);
    return { c, run, status };
  });
  const doneCount = rows.filter((r) => r.status === "done").length;

  return (
    <div>
      {!compact && (
        <p className="mb-3 text-sm text-stone-600">
          {formatShopDate(now.date)} · {doneCount} of {rows.length} done <InfoTip id="playbook.today" />
        </p>
      )}
      <ul className={cn("grid gap-3", !compact && "md:grid-cols-2")}>
        {rows.map(({ c, run, status }) => {
          const total = c.items.length;
          const done = run?.doneCount ?? 0;
          const pct = total ? Math.round((done / total) * 100) : 0;
          return (
            <li key={c.id}>
              <Card
                className={cn(
                  "flex h-full flex-col p-4",
                  status === "overdue" && "ring-red-200",
                  status === "done" && "bg-stone-50",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900">{c.name}</p>
                    <p className="text-sm text-stone-500">
                      {status === "done" && run?.completedAt
                        ? `Signed off by ${run.completedBy} at ${new Date(run.completedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
                        : c.windowEnd
                          ? `Finish by ${formatTime(c.windowEnd)}`
                          : describeSchedule(c)}
                    </p>
                  </div>
                  <RunStatusBadge status={status} />
                </div>
                {run && (
                  <div className="mt-3">
                    <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className={cn("h-full rounded-full", status === "done" ? "bg-emerald-500" : "bg-brand-500")}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {done} of {total} items
                    </p>
                  </div>
                )}
                {run && run.outOfRange.length > 0 && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-red-700">
                    <AlertTriangle className="size-4" />
                    {run.outOfRange.length} reading{run.outOfRange.length > 1 ? "s" : ""} out of range
                  </p>
                )}
                <div className="mt-auto flex items-center gap-2 pt-3">
                  {run ? (
                    <LinkButton
                      href={`/playbook/runs/${run.id}`}
                      variant={status === "done" ? "secondary" : "primary"}
                      size="sm"
                    >
                      {status === "done" ? "View" : "Continue"} <ArrowRight className="size-4" />
                    </LinkButton>
                  ) : (
                    <StartRunButton
                      checklistId={c.id}
                      size="sm"
                      variant={status === "upcoming" ? "secondary" : "primary"}
                    >
                      Start
                    </StartRunButton>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
