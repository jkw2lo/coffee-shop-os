"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button, Card, cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { deleteShift, saveShift } from "@/lib/timeclock/actions";
import { formatDuration, msToShopTime, shopTimeToMs, workedMinutes } from "@/core/timeclock/hours";
import type { ShiftRow } from "@/lib/timeclock/queries";

type Person = { id: string; name: string };

/** Add a missed shift or fix one, in the shop's local time. A reason is required. */
export function ShiftEditor({
  shift,
  people,
  timeZone,
  defaultDate,
  onDone,
}: {
  shift: ShiftRow | null;
  people: Person[];
  timeZone: string;
  defaultDate: string;
  onDone: () => void;
}) {
  const t = useT();
  const start = shift ? msToShopTime(shift.clockIn, timeZone) : { date: defaultDate, time: "07:00" };
  const end = shift?.clockOut ? msToShopTime(shift.clockOut, timeZone) : null;
  const [userId, setUserId] = useState(shift?.userId ?? people[0]?.id ?? "");
  const [date, setDate] = useState(start.date);
  const [inTime, setInTime] = useState(start.time);
  const [outDate, setOutDate] = useState(end?.date ?? start.date);
  const [outTime, setOutTime] = useState(end?.time ?? (shift ? "" : "15:00"));
  const [breakMinutes, setBreakMinutes] = useState(String(shift?.breakMinutes ?? 0));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await saveShift({
        id: shift?.id,
        userId,
        clockIn: shopTimeToMs(date, inTime, timeZone),
        clockOut: outTime ? shopTimeToMs(outDate, outTime, timeZone) : null,
        breakMinutes: Number(breakMinutes) || 0,
        editNote: reason,
      });
      if (res.ok) onDone();
      else setError(res.error);
    });
  }

  return (
    <Card className="space-y-3 p-4 ring-2 ring-brand-300">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Person")}</span>
          <select className={inputClass} value={userId} disabled={!!shift} onChange={(e) => setUserId(e.target.value)}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Break (minutes)")}</span>
          <input className={inputClass} inputMode="numeric" value={breakMinutes} onChange={(e) => setBreakMinutes(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Clock in")}</span>
          <span className="flex gap-2">
            <input type="date" className={inputClass} value={date} onChange={(e) => { setDate(e.target.value); if (!outTime) setOutDate(e.target.value); }} />
            <input type="time" className={cn(inputClass, "w-32!")} value={inTime} onChange={(e) => setInTime(e.target.value)} />
          </span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Clock out")}</span>
          <span className="flex gap-2">
            <input type="date" className={inputClass} value={outDate} onChange={(e) => setOutDate(e.target.value)} />
            <input type="time" className={cn(inputClass, "w-32!")} value={outTime} onChange={(e) => setOutTime(e.target.value)} />
          </span>
          <span className="mt-1 block text-xs text-stone-500">{t("Leave the time empty if they're still on shift.")}</span>
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("Why are you changing this?")}</span>
        <input
          className={inputClass}
          value={reason}
          maxLength={300}
          placeholder={t("e.g. Forgot to clock out, left at 3pm")}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      {error && <p className="text-sm text-red-600">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {shift && (
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => {
              if (confirm(t("Delete this shift? It can't be undone.")))
                startTransition(async () => {
                  const res = await deleteShift(shift.id);
                  if (res.ok) onDone();
                  else setError(res.error);
                });
            }}
          >
            <Trash2 className="size-4" /> {t("Delete")}
          </Button>
        )}
        <Button variant="ghost" onClick={onDone}>
          {t("Cancel")}
        </Button>
        <Button variant="primary" disabled={pending || !reason.trim()} onClick={save}>
          {pending ? t("Saving…") : t("Save shift")}
        </Button>
      </div>
    </Card>
  );
}

/** A person's shifts for the week, with edit buttons for managers. */
export function ShiftList({
  shifts,
  people,
  timeZone,
  canEdit,
  weekStartDate,
  now,
}: {
  shifts: ShiftRow[];
  people: Person[];
  timeZone: string;
  canEdit: boolean;
  weekStartDate: string;
  now: number;
}) {
  const t = useT();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="space-y-3">
      {canEdit && editing === "new" && (
        <ShiftEditor shift={null} people={people} timeZone={timeZone} defaultDate={weekStartDate} onDone={() => setEditing(null)} />
      )}
      {canEdit && editing !== "new" && (
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4" /> {t("Add a shift")}
        </Button>
      )}
      <Card className="divide-y divide-stone-100">
        {shifts.length === 0 && <p className="px-4 py-6 text-sm text-stone-500">{t("No shifts this week.")}</p>}
        {shifts.map((s) =>
          editing === s.id ? (
            <div key={s.id} className="p-3">
              <ShiftEditor shift={s} people={people} timeZone={timeZone} defaultDate={weekStartDate} onDone={() => setEditing(null)} />
            </div>
          ) : (
            <div key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              <span className="w-28 font-medium text-stone-900">{s.userName}</span>
              <span className="text-stone-600 tabular-nums">
                {msToShopTime(s.clockIn, timeZone).date} {msToShopTime(s.clockIn, timeZone).time} –{" "}
                {s.clockOut ? msToShopTime(s.clockOut, timeZone).time : <span className="font-medium text-emerald-700">{t("on shift")}</span>}
              </span>
              {s.breakMinutes > 0 && <span className="text-stone-400">{t("{n} min break", { n: s.breakMinutes })}</span>}
              <span className="ml-auto font-semibold tabular-nums text-stone-900">{formatDuration(workedMinutes(s, now))}</span>
              {s.editedBy && (
                <span className="basis-full text-xs text-amber-700">
                  {t("Edited by {name}: {reason}", { name: s.editedBy, reason: s.editNote })}
                </span>
              )}
              {canEdit && (
                <button
                  type="button"
                  aria-label={t("Edit shift")}
                  onClick={() => setEditing(s.id)}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <Pencil className="size-4" />
                </button>
              )}
            </div>
          ),
        )}
      </Card>
    </div>
  );
}
