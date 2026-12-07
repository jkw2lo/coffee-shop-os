"use client";

import {
  AlertTriangle,
  Check,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  LockOpen,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { completeRun, recordResult, reopenRun } from "@/lib/playbook/actions";
import { formatReading } from "@/lib/playbook/format";
import { useStaffName } from "@/lib/playbook/staff-name";
import { formatShopDate, isOutOfRange } from "@/lib/playbook/time";
import type { ChecklistItemDef, ResultRow, RunDetail } from "@/lib/playbook/types";

type Patch = { done?: boolean; value?: number | null; text?: string; note?: string };

function timeOf(ms: number) {
  return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function rangeText(i: Pick<ChecklistItemDef, "min" | "max" | "unit">) {
  if (i.min !== null && i.max !== null) {
    return `OK ${formatReading(i.min, i.unit)} – ${formatReading(i.max, i.unit)}`;
  }
  if (i.max !== null) return `OK up to ${formatReading(i.max, i.unit)}`;
  if (i.min !== null) return `OK from ${formatReading(i.min, i.unit)}`;
  return "";
}

export function RunView({ run, canReopen }: { run: RunDetail; canReopen: boolean }) {
  const [name, setName] = useStaffName();
  const [editingName, setEditingName] = useState(false);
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
          recordedBy: name,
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
  const needsName = !name.trim();

  function save(item: ChecklistItemDef, patch: Patch) {
    if (needsName) {
      setEditingName(true);
      setError("Add your name first so entries show who did them.");
      return;
    }
    setError(null);
    startTransition(async () => {
      applyOptimistic({ item, patch });
      const res = await recordResult({ runId: run.id, itemId: item.id, by: name, ...patch });
      if (!res.ok) setError(res.error);
    });
  }

  function signOff() {
    setError(null);
    startTransition(async () => {
      const res = await completeRun(run.id, name);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook" className="hover:text-stone-800">
          Today
        </Link>
        <ChevronRight className="size-4" />
        <span>{run.checklist.name}</span>
      </nav>

      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
            {run.checklist.name}
          </h2>
          <p className="text-stone-500">{formatShopDate(run.date, { year: true })}</p>
        </div>
        {signedOff ? (
          <Badge tone="green" className="px-3 py-1 text-sm">
            <CircleCheck className="mr-1.5 size-4" /> Signed off by {run.completedBy} at{" "}
            {timeOf(run.completedAt!)}
          </Badge>
        ) : (
          <span className="text-sm font-medium text-stone-600 tabular-nums">
            {doneCount} of {items.length} done
          </span>
        )}
      </header>

      {!signedOff && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white px-4 py-3 ring-1 ring-stone-200">
          <UserRound className="size-4 text-stone-400" />
          {needsName || editingName ? (
            <form
              className="flex flex-1 flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const v = new FormData(e.currentTarget).get("name")?.toString().trim() ?? "";
                if (v) {
                  setName(v);
                  setEditingName(false);
                  setError(null);
                }
              }}
            >
              <label htmlFor="staff-name" className="text-sm text-stone-600">
                Who&apos;s filling this in?
              </label>
              <input
                id="staff-name"
                name="name"
                defaultValue={name}
                autoFocus
                placeholder="Your name"
                className={cn(inputClass, "w-48!")}
              />
              <Button type="submit" size="sm" variant="primary">
                Save
              </Button>
            </form>
          ) : (
            <span className="text-sm text-stone-600">
              Recording as <strong className="text-stone-900">{name}</strong>{" "}
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="ml-1 text-brand-700 hover:underline"
              >
                Not you?
              </button>
            </span>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <Card className="divide-y divide-stone-100 overflow-hidden">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            result={results[item.id]}
            disabled={signedOff}
            onSave={(patch) => save(item, patch)}
          />
        ))}
      </Card>

      <div className="sticky bottom-16 mt-4 rounded-xl bg-white/95 p-4 ring-1 ring-stone-200 backdrop-blur lg:bottom-4">
        {signedOff ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">
              This checklist is locked. Corrections need a manager to reopen it.
            </p>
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
                <LockOpen className="size-4" /> Reopen
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">
              {missingRequired.length
                ? `${missingRequired.length} required item${missingRequired.length > 1 ? "s" : ""} left`
                : unexplained.length
                  ? "Explain each out-of-range reading to sign off"
                  : "Everything's done"}
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={signOff}
              disabled={pending || needsName || missingRequired.length > 0 || unexplained.length > 0}
            >
              <Check className="size-5" /> Sign off
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  result,
  disabled,
  onSave,
}: {
  item: ChecklistItemDef;
  result: ResultRow | undefined;
  disabled: boolean;
  onSave: (patch: Patch) => void;
}) {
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
        >
          How to <ExternalLink className="size-3" />
        </Link>
      )}
      {result?.done && result.recordedBy && (
        <span className="text-xs text-stone-400">
          {result.recordedBy} · {timeOf(result.recordedAt)}
        </span>
      )}
      {!item.required && <span className="text-xs text-stone-400">optional</span>}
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
            "flex size-9 shrink-0 items-center justify-center rounded-lg ring-2 ring-inset transition-colors",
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
          className="min-w-0 flex-1 text-left"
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
        <div className="min-w-0 flex-1">
          <span className="block text-stone-900">{item.label}</span>
          {(item.kind === "temperature" || item.kind === "number") && (
            <span className={cn("text-xs", flagged ? "font-medium text-red-700" : "text-stone-500")}>
              {flagged ? "Out of range · " : ""}
              {rangeText(item)}
            </span>
          )}
        </div>
        {item.kind === "text" ? null : (
          <div className="flex items-center gap-1.5">
            <input
              key={version}
              aria-label={item.label}
              inputMode="decimal"
              disabled={disabled}
              defaultValue={result?.value ?? ""}
              onBlur={(e) => {
                const raw = e.currentTarget.value.trim();
                const value = raw === "" ? null : Number(raw);
                if (value !== null && !Number.isFinite(value)) return;
                if (value !== (result?.value ?? null)) onSave({ value });
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className={cn(
                inputClass,
                "h-11 w-24! text-right text-lg font-semibold tabular-nums",
                flagged && "ring-red-400",
              )}
            />
            <span className="w-8 text-sm text-stone-500">{item.unit}</span>
          </div>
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
          <label className="mb-1 block text-xs font-medium text-red-800">
            What did you do about it?
          </label>
          <input
            key={`note-${version}`}
            disabled={disabled}
            defaultValue={result?.note ?? ""}
            placeholder="e.g. Moved milk to the walk-in, called the fridge tech"
            onBlur={(e) => {
              if (e.currentTarget.value !== (result?.note ?? "")) onSave({ note: e.currentTarget.value });
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={cn(inputClass, "ring-red-300")}
          />
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-3 pl-12">{meta}</div>
    </div>
  );
}
