"use client";

import { LocalDate, ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import type { T } from "@/i18n/translate";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  LockOpen,
} from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { completeRun, recordResult, reopenRun } from "@/lib/playbook/actions";
import { formatReading } from "@/lib/playbook/format";
import { isOutOfRange } from "@/lib/playbook/time";
import type { ChecklistItemDef, ResultRow, RunDetail } from "@/lib/playbook/types";

type Patch = { done?: boolean; value?: number | null; text?: string; note?: string };

function rangeText(i: Pick<ChecklistItemDef, "min" | "max" | "unit">, t: T) {
  if (i.min !== null && i.max !== null) {
    return t("OK {from} – {to}", { from: formatReading(i.min, i.unit), to: formatReading(i.max, i.unit) });
  }
  if (i.max !== null) return t("OK up to {value}", { value: formatReading(i.max, i.unit) });
  if (i.min !== null) return t("OK from {value}", { value: formatReading(i.min, i.unit) });
  return "";
}

/** Quick picks for what was done about a reading out of range. */
const COMMON_ACTIONS = [
  "Moved items to another fridge",
  "Adjusted the thermostat",
  "Re-checked 30 minutes later",
  "Called for service",
  "Remade the sanitizer",
];

/** Enter in one reading jumps to the next, so a fridge round needs no tapping around. */
function focusNextReading(from: HTMLElement) {
  const all = [...document.querySelectorAll<HTMLInputElement>("input[data-reading]:not(:disabled)")];
  const next = all[all.indexOf(from as HTMLInputElement) + 1];
  if (next) next.focus();
  else from.blur();
}

export function RunView({
  run,
  canReopen,
  userName,
}: {
  run: RunDetail;
  canReopen: boolean;
  userName: string;
}) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [results, applyOptimistic] = useOptimistic(
    run.results,
    (state: Record<string, ResultRow>, u: { item: ChecklistItemDef; patch: Patch }) => {
      const prev = state[u.item.id];
      const value = u.patch.value !== undefined ? u.patch.value : (prev?.value ?? null);
      const text = u.patch.text ?? prev?.text ?? "";
      const done =
        u.item.kind === "check"
          ? (u.patch.done ?? prev?.done ?? false)
          : u.item.kind === "text"
            ? text.trim().length > 0
            : value !== null;
      return {
        ...state,
        [u.item.id]: {
          itemId: u.item.id,
          label: u.item.label,
          kind: u.item.kind,
          unit: u.item.unit,
          min: u.item.min,
          max: u.item.max,
          done,
          value,
          text,
          note: u.patch.note ?? prev?.note ?? "",
          outOfRange: isOutOfRange(value, u.item.min, u.item.max),
          recordedBy: userName,
          recordedAt: Date.now(),
        },
      };
    },
  );

  const signedOff = run.completedAt !== null;
  const items = run.checklist.items;
  const doneCount = items.filter((i) => results[i.id]?.done).length;
  const missingRequired = items.filter((i) => i.required && !results[i.id]?.done);
  const unexplained = items.filter((i) => results[i.id]?.outOfRange && !results[i.id]?.note.trim());
  function save(item: ChecklistItemDef, patch: Patch) {
    setError(null);
    startTransition(async () => {
      applyOptimistic({ item, patch });
      const res = await recordResult({ runId: run.id, itemId: item.id, ...patch });
      if (!res.ok) setError(res.error);
    });
  }

  function signOff() {
    setError(null);
    startTransition(async () => {
      const res = await completeRun(run.id);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook" className="hover:text-stone-800"><Tr text={"Today"} /></Link>
        <ChevronRight className="size-4" />
        <span>{run.checklist.name}</span>
      </nav>

      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
            {run.checklist.name}
          </h2>
          <p className="text-stone-500"><ShopDate date={run.date} year /></p>
        </div>
        {signedOff ? (
          <Badge tone="green" className="px-3 py-1 text-sm">
            <CircleCheck className="mr-1.5 size-4" />{" "}<Tr text={"Signed off by {completedBy} at"} vars={{ completedBy: run.completedBy }} />{" "}
            <LocalDate value={run.completedAt!} kind="time" />
          </Badge>
        ) : (
          <span className="text-sm font-medium text-stone-600 tabular-nums"><Tr text={"{doneCount} of {length} done"} vars={{ doneCount, length: items.length }} /></span>
        )}
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <Tr text={error} />
        </p>
      )}

      <Card className="divide-y divide-stone-100 overflow-hidden">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            result={results[item.id]}
            last={run.lastValues[item.id] ?? null}
            pastNotes={run.pastNotes[item.id] ?? []}
            disabled={signedOff}
            onSave={(patch) => save(item, patch)}
          />
        ))}
      </Card>

      <div className="sticky bottom-16 mt-4 rounded-xl bg-white/95 p-4 ring-1 ring-stone-200 backdrop-blur lg:bottom-4">
        {signedOff ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600"><Tr text={"This checklist is locked. Corrections need a manager to reopen it."} /></p>
            {canReopen && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await reopenRun(run.id);
                    if (!res.ok) setError(res.error);
                  })
                }
              >
                <LockOpen className="size-4" />{" "}<Tr text={"Reopen"} /></Button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">
              {missingRequired.length
                ? t(missingRequired.length === 1 ? "{n} required item left" : "{n} required items left", { n: missingRequired.length })
                : unexplained.length
                  ? <Tr text={"Explain each out-of-range reading to sign off"} />
                  : <Tr text={"Everything's done"} />}
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={signOff}
              disabled={pending || missingRequired.length > 0 || unexplained.length > 0}
            >
              <Check className="size-5" />{" "}<Tr text={"Sign off"} /></Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  result,
  last,
  pastNotes,
  disabled,
  onSave,
}: {
  item: ChecklistItemDef;
  result: ResultRow | undefined;
  last: number | null;
  pastNotes: string[];
  disabled: boolean;
  onSave: (patch: Patch) => void;
}) {
  const t = useT();
  const done = result?.done ?? false;
  const flagged = result?.outOfRange ?? false;
  // Remount inputs when the saved value changes, e.g. another device edited it.
  const version = `${item.id}-${result?.recordedAt ?? 0}`;

  const meta = (
    <>
      {item.sopId && item.sopTitle && (
        <Link
          href={`/playbook/procedures/${item.sopId}`}
          target="_blank"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
        ><Tr text={"How to"} />{" "}<ExternalLink className="size-3" />
        </Link>
      )}
      {result?.done && result.recordedBy && (
        <span className="text-xs text-stone-400">
          {result.recordedBy} · <LocalDate value={result.recordedAt} kind="time" />
        </span>
      )}
      {!item.required && <span className="text-xs text-stone-400"><Tr text={"optional"} /></span>}
    </>
  );

  if (item.kind === "check") {
    return (
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={item.label}
          disabled={disabled}
          onClick={() => onSave({ done: !done })}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg ring-2 ring-inset transition-colors touch:size-12",
            done
              ? "bg-emerald-600 text-white ring-emerald-600"
              : "bg-white text-transparent ring-stone-300 hover:ring-brand-500",
            disabled && "cursor-default",
          )}
        >
          <Check className="size-5" strokeWidth={3} />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSave({ done: !done })}
          className="min-w-0 flex-1 py-1 text-left"
        >
          <span className={cn("block text-stone-900", done && "text-stone-500")}>{item.label}</span>
        </button>
        <span className="flex shrink-0 flex-col items-end gap-0.5">{meta}</span>
      </div>
    );
  }

  return (
    <div className={cn("px-4 py-3", flagged && "bg-red-50/60")}>
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            flagged
              ? "bg-red-600 text-white"
              : done
                ? "bg-emerald-600 text-white"
                : "bg-stone-100 text-stone-400",
          )}
        >
          {flagged ? <AlertTriangle className="size-5" /> : <Check className="size-5" strokeWidth={3} />}
        </span>
        {/* Keeps the label readable on phones: the reading drops to its own line instead. */}
        <div className="min-w-[10rem] flex-1">
          <span className="block text-stone-900">{item.label}</span>
          {(item.kind === "temperature" || item.kind === "number") && (
            <span className={cn("text-xs", flagged ? "font-medium text-red-700" : "text-stone-500")}>
              {flagged ? <Tr text={"Out of range · "} /> : ""}
              {rangeText(item, t)}
            </span>
          )}
        </div>
        {item.kind === "text" ? null : (
          <ReadingInput
            key={version}
            item={item}
            value={result?.value ?? null}
            last={last}
            flagged={flagged}
            disabled={disabled}
            onSave={(value) => onSave({ value })}
          />
        )}
      </div>
      {item.kind === "text" && (
        <textarea
          key={version}
          aria-label={item.label}
          disabled={disabled}
          defaultValue={result?.text ?? ""}
          rows={2}
          onBlur={(e) => {
            if (e.currentTarget.value !== (result?.text ?? "")) onSave({ text: e.currentTarget.value });
          }}
          className={cn(inputClass, "mt-2")}
        />
      )}
      {flagged && (
        <div className="mt-2 pl-12">
          <label className="mb-1 block text-xs font-medium text-red-800"><Tr text={"What did you do about it?"} /></label>
          <input
            key={`note-${version}`}
            disabled={disabled}
            defaultValue={result?.note ?? ""}
            placeholder={t("e.g. Moved milk to the walk-in, called the fridge tech")}
            onBlur={(e) => {
              if (e.currentTarget.value !== (result?.note ?? "")) onSave({ note: e.currentTarget.value });
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={cn(inputClass, "ring-red-300")}
          />
          {!disabled && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[...pastNotes, ...COMMON_ACTIONS.map((a) => t(a))]
                .filter((n, i, all) => all.indexOf(n) === i)
                .slice(0, 6)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onSave({ note: n })}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-red-900 ring-1 ring-red-200 hover:bg-red-50 touch:py-2"
                  >
                    {n}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-3 pl-12">{meta}</div>
    </div>
  );
}

/** A reading with − / + nudges and a one-tap "same as last time". */
function ReadingInput({
  item,
  value,
  last,
  flagged,
  disabled,
  onSave,
}: {
  item: ChecklistItemDef;
  value: number | null;
  last: number | null;
  flagged: boolean;
  disabled: boolean;
  onSave: (value: number | null) => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value === null ? "" : String(value));
  const step = item.unit === "ppm" ? 50 : item.unit === "s" ? 1 : 1;
  const commit = (raw: string) => {
    const v = raw.trim() === "" ? null : Number(raw);
    if (v !== null && !Number.isFinite(v)) return;
    if (v !== value) onSave(v);
  };
  const nudge = (dir: 1 | -1) => {
    const base = draft.trim() === "" ? (last ?? item.min ?? 0) : Number(draft);
    if (!Number.isFinite(base)) return;
    const next = String(Math.round((base + dir * step) * 10) / 10);
    setDraft(next);
    commit(next);
  };
  const btn =
    "flex size-11 items-center justify-center rounded-lg bg-stone-100 text-lg font-semibold text-stone-700 hover:bg-stone-200 disabled:opacity-40";
  return (
    <div className="ml-12 flex flex-col items-start gap-1 sm:ml-0 sm:items-end">
      <div className="flex items-center gap-1.5">
        {!disabled && (
          <button type="button" className={btn} onClick={() => nudge(-1)} aria-label={t("Lower {item}", { item: item.label })}>
            −
          </button>
        )}
        <input
          data-reading
          aria-label={item.label}
          inputMode="decimal"
          enterKeyHint="next"
          disabled={disabled}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(e.currentTarget.value);
              focusNextReading(e.currentTarget);
            }
          }}
          className={cn(inputClass, "h-11 w-20! text-right text-lg font-semibold tabular-nums", flagged && "ring-red-400")}
        />
        {!disabled && (
          <button type="button" className={btn} onClick={() => nudge(1)} aria-label={t("Raise {item}", { item: item.label })}>
            +
          </button>
        )}
        <span className="w-8 text-sm text-stone-500">{item.unit}</span>
      </div>
      {!disabled && value === null && last !== null && (
        <button
          type="button"
          onClick={() => {
            setDraft(String(last));
            onSave(last);
          }}
          className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
        >
          {t("Same as last: {value}", { value: formatReading(last, item.unit) })}
        </button>
      )}
    </div>
  );
}
