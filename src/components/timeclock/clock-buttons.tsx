"use client";

import { AlertTriangle, Coffee, LogIn, LogOut, Timer } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { LocalDate } from "@/components/local-date";
import { Button, cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { clockIn, clockOut, endBreak, startBreak } from "@/lib/timeclock/actions";
import { formatDuration, shiftStatus, workedMinutes, type Shift } from "@/core/timeclock/hours";

/** Clock in, take a break and clock out, with the time worked so far. */
export function ClockButtons({
  shift,
  renderedAt,
  compact = false,
}: {
  shift: Shift | null;
  /** The server's clock when the page was made, so the first render matches it. */
  renderedAt: number;
  compact?: boolean;
}) {
  const t = useT();
  const [now, setNow] = useState(renderedAt);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Catch up right after the page loads, then tick every 30 seconds.
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const status = shiftStatus(shift, now);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      setNow(Date.now());
    });

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-xl p-4 ring-1",
        status === "out" ? "bg-white ring-stone-200" : status === "too_long" ? "bg-amber-50 ring-amber-200" : "bg-emerald-50 ring-emerald-200",
        compact && "p-3",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          status === "out" ? "bg-stone-100 text-stone-500" : status === "too_long" ? "bg-amber-100 text-amber-700" : "bg-emerald-600 text-white",
        )}
      >
        {status === "too_long" ? <AlertTriangle className="size-5" /> : status === "break" ? <Coffee className="size-5" /> : <Timer className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        {status === "out" && <p className="font-medium text-stone-900">{t("You're clocked out")}</p>}
        {shift && status !== "out" && (
          <>
            <p className="font-medium text-stone-900">
              {status === "break"
                ? t("On break")
                : status === "too_long"
                  ? t("Still clocked in from an earlier shift?")
                  : t("Clocked in")}
            </p>
            <p className="text-sm text-stone-600">
              {t("Since")} <LocalDate value={shift.clockIn} kind={status === "too_long" ? "datetime" : "time"} /> ·{" "}
              {t("{hours} worked", { hours: formatDuration(workedMinutes(shift, now)) })}
            </p>
            {status === "too_long" && (
              <p className="text-xs text-amber-800">{t("Clock out now and ask a manager to fix the time.")}</p>
            )}
          </>
        )}
        {error && <p className="text-sm text-red-600">{t(error)}</p>}
      </div>
      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
        {status === "out" && (
          <Button variant="primary" size="lg" disabled={pending} onClick={() => run(clockIn)}>
            <LogIn className="size-5" /> {t("Clock in")}
          </Button>
        )}
        {status === "working" && (
          <Button size="lg" disabled={pending} onClick={() => run(startBreak)}>
            <Coffee className="size-5" /> {t("Start break")}
          </Button>
        )}
        {status === "break" && (
          <Button variant="primary" size="lg" disabled={pending} onClick={() => run(endBreak)}>
            {t("End break")}
          </Button>
        )}
        {status !== "out" && (
          <Button size="lg" disabled={pending} onClick={() => run(() => clockOut())}>
            <LogOut className="size-5" /> {t("Clock out")}
          </Button>
        )}
        {!compact && (
          <Link href="/timeclock" className="self-center px-1 text-sm font-medium text-brand-700 hover:underline">
            {t("My hours")}
          </Link>
        )}
      </div>
    </div>
  );
}
