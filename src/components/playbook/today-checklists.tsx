import { getT, getLocale } from "@/i18n/server";
import { formatClock } from "@/i18n/translate";
import { Tr } from "@/components/tr";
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
import { TodaySection } from "@/components/today/today-section";
import type { ChecklistDef, RunSummary } from "@/lib/playbook/types";
import type { Locale } from "@/i18n/config";
import type { T } from "@/i18n/translate";
import { StartRunButton } from "./start-run-button";

/**
 * Checklists due today in the shop's timezone, with live progress.
 * Renders at request time: it depends on the clock and on fresh runs.
 */
export async function TodayChecklists({ compact = false, attentionOnly = false }: { compact?: boolean; attentionOnly?: boolean }) {
  const t = await getT();
  const locale = await getLocale();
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
    if (attentionOnly) return null;
    return (
      <Card className="p-5 text-sm text-stone-500"><Tr text={"No checklists scheduled for today."} />{" "}
        <Link href="/playbook/checklists" className="font-medium text-brand-700 hover:underline"><Tr text={"Set one up"} /></Link>
      </Card>
    );
  }

  const rows = todays.map((c) => {
    const run = runByChecklist.get(c.id) ?? null;
    const status = checklistStatus(c, run && { completed: run.completedAt !== null }, now.minutes);
    return { c, run, status };
  });
  const doneCount = rows.filter((r) => r.status === "done").length;

  if (attentionOnly) {
    const now = rows.filter((r) => r.status === "overdue" || r.status === "due" || r.status === "in_progress" || (r.run?.outOfRange.length ?? 0) > 0);
    if (now.length === 0) return null;
    const later = rows.filter((r) => r.status === "upcoming").length;
    return (
      <TodaySection
        id="checklists"
        title={<Tr text={"Checklists"} />}
        info={<InfoTip id="today.checklists" />}
        link={{ href: "/playbook", label: <Tr text={"Playbook"} /> }}
      >
        <p className="mb-3 text-sm text-stone-500">
          {t("{done} of {total} done today", { done: doneCount, total: rows.length })}
          {later > 0 && ` · ${t("{n} later today", { n: later })}`}
        </p>
        <ChecklistCards rows={now} compact={compact} locale={locale} t={t} />
      </TodaySection>
    );
  }

  return (
    <div>
      {!compact && (
        <p className="mb-3 text-sm text-stone-600"><Tr text={"{date} · {doneCount} of {length} done"} vars={{ date: formatShopDate(now.date, { locale }), doneCount, length: rows.length }} />{" "}<InfoTip id="playbook.today" />
        </p>
      )}
      <ChecklistCards rows={rows} compact={compact} locale={locale} t={t} />
    </div>
  );
}

type Row = { c: ChecklistDef; run: RunSummary | null; status: ReturnType<typeof checklistStatus> };

function ChecklistCards({ rows, compact, locale, t }: { rows: Row[]; compact: boolean; locale: Locale; t: T }) {
  return (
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
                      ? t("Signed off by {name} at {time}", { name: run.completedBy, time: formatClock(locale, run.completedAt) })
                      : c.windowEnd
                        ? t("Finish by {time}", { time: formatTime(c.windowEnd, t) })
                        : describeSchedule(c, t)}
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
                  <p className="mt-1 text-xs text-stone-500"><Tr text={"{done} of {total} items"} vars={{ done, total }} /></p>
                </div>
              )}
              {run && run.outOfRange.length > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-red-700">
                  <AlertTriangle className="size-4" />{run.outOfRange.length > 1 ? <Tr text={"{length} readings"} vars={{ length: run.outOfRange.length }} /> : <Tr text={"{length} reading"} vars={{ length: run.outOfRange.length }} />}{" "}<Tr text={"out of range"} /></p>
              )}
              <div className="mt-auto flex items-center gap-2 pt-3">
                {run ? (
                  <LinkButton
                    href={`/playbook/runs/${run.id}`}
                    variant={status === "done" ? "secondary" : "primary"}
                    size="sm"
                  >
                    {status === "done" ? <Tr text={"View"} /> : <Tr text={"Continue"} />} <ArrowRight className="size-4" />
                  </LinkButton>
                ) : (
                  <StartRunButton
                    checklistId={c.id}
                    size="sm"
                    variant={status === "upcoming" ? "secondary" : "primary"}
                  ><Tr text={"Start"} /></StartRunButton>
                )}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
