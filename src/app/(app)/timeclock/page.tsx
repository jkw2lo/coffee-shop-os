import { GuideTip } from "@/components/guide-tip/guide-tip";
import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { InfoTip } from "@/components/info-tip";
import { ClockButtons } from "@/components/timeclock/clock-buttons";
import { ShiftList } from "@/components/timeclock/shift-editor";
import { Card, PageHeader, cn } from "@/components/ui";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/translate";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { addDays, formatDuration, LONG_SHIFT_HOURS, nowMs, shopDate, shopTimeToMs, weekGrid, weekStart, workedMinutes } from "@/core/timeclock/hours";
import { getOpenShift, getOpenShifts, getShiftsBetween, getTeam } from "@/lib/timeclock/queries";

export const metadata: Metadata = { title: "Time clock" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function TimeClockPage({ searchParams }: PageProps<"/timeclock">) {
  await connection();
  const [user, shop, t, locale, sp] = await Promise.all([getCurrentUser(), getMainLocation(), getT(), getLocale(), searchParams]);
  const now = nowMs();
  const today = shopDate(now, shop.timezone);
  const start = weekStart(typeof sp.week === "string" && DATE.test(sp.week) ? sp.week : today);
  const from = shopTimeToMs(start, "00:00", shop.timezone);
  const to = shopTimeToMs(addDays(start, 7), "00:00", shop.timezone);
  const manager = user.can.manageTime;

  const [mine, open, shifts, team, openAll] = await Promise.all([
    getShiftsBetween(from, to, user.id),
    getOpenShift(user.id),
    manager ? getShiftsBetween(from, to) : Promise.resolve([]),
    manager ? getTeam() : Promise.resolve([]),
    manager ? getOpenShifts() : Promise.resolve([]),
  ]);
  const { days, grid } = weekGrid(manager ? shifts : mine, start, shop.timezone, now);
  const myTotal = mine.reduce((s, x) => s + workedMinutes(x, now), 0);
  const stale = openAll.filter((s) => now - s.clockIn > LONG_SHIFT_HOURS * 3_600_000);
  const dayLabel = (d: string) => formatDate(locale, new Date(`${d}T12:00:00Z`), { weekday: "short", day: "numeric", timeZone: "UTC" });
  const nameOf = new Map(team.map((p) => [p.id, p.name]));

  return (
    <>
      <PageHeader
        title={t("Time clock")}
        info={<InfoTip id="timeclock" />}
        description={t("A record of when people worked, to check payroll against. It isn't a payroll system.")}
        actions={
          <span
            title={t("Coming soon")}
            className="inline-flex cursor-default items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-stone-400 ring-1 ring-stone-200 ring-dashed"
          >
            <CalendarClock className="size-4" /> {t("Schedule")} <span className="text-xs">{t("· soon")}</span>
          </span>
        }
      />

      <div className="mb-6">
        <ClockButtons shift={open} renderedAt={now} compact />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={`/timeclock?week=${addDays(start, -7)}`} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label={t("Previous week")}>
          <ChevronLeft className="size-5" />
        </Link>
        <p className="font-semibold text-stone-900">
          {t("Week of {date}", { date: formatDate(locale, new Date(`${start}T12:00:00Z`), { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) })}
        </p>
        <Link href={`/timeclock?week=${addDays(start, 7)}`} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label={t("Next week")}>
          <ChevronRight className="size-5" />
        </Link>
        {start !== weekStart(today) && (
          <Link href="/timeclock" className="text-sm font-medium text-brand-700 hover:underline">
            {t("This week")}
          </Link>
        )}
        {manager && (
          <a href={`/api/export/${"time-entries"}`} download className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50">
            <Download className="size-4" /> CSV
          </a>
        )}
      </div>

      {manager && stale.length > 0 && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4" /> {t("Possibly forgot to clock out")}
          </p>
          <p>{stale.map((s) => s.userName).join(", ")}</p>
        </div>
      )}

      <Card className="mb-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-xs text-stone-500">
            <tr>
              <th className="px-3 py-2 text-left font-medium">{t("Person")}</th>
              {days.map((d) => (
                <th key={d} className={cn("px-2 py-2 text-right font-medium", d === today && "text-brand-800")}>
                  {dayLabel(d)}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium">{t("Total")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {[...grid].map(([userId, row]) => {
              const total = Object.values(row).reduce((a, b) => a + b, 0);
              return (
                <tr key={userId}>
                  <td className="px-3 py-2 font-medium text-stone-900">{nameOf.get(userId) ?? user.name}</td>
                  {days.map((d) => (
                    <td key={d} className="px-2 py-2 text-right tabular-nums text-stone-700">
                      {row[d] ? formatDuration(row[d]) : <span className="text-stone-300">–</span>}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-semibold tabular-nums text-stone-900">{formatDuration(total)}</td>
                </tr>
              );
            })}
            {grid.size === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-6 text-center text-stone-500">
                  {t("No shifts this week.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <h2 className="mb-3 font-semibold text-stone-900">{manager ? t("Shifts") : t("My shifts · {total}", { total: formatDuration(myTotal) })}</h2>
      <ShiftList
        shifts={manager ? shifts : mine}
        people={team.filter((p) => p.active)}
        timeZone={shop.timezone}
        canEdit={manager}
        weekStartDate={start}
        now={now}
      />
      <GuideTip id="timeclock" />
    </>
  );
}
