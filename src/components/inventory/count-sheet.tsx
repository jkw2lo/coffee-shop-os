"use client";

import { InfoTip } from "@/components/info-tip";
import { Check, ChevronRight, CircleCheck, Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { completeCount, discardCount, recordCount } from "@/lib/inventory/actions";
import { formatCount } from "@/lib/inventory/format";
import type { CountDetail, CountLine, StockRow } from "@/lib/inventory/types";
import { formatShopDate } from "@/lib/playbook/time";
import { formatNumber } from "@/lib/recipes/format";

export function CountSheet({
  count,
  userName,
  canCount,
}: {
  count: CountDetail;
  userName: string;
  canCount: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lines, applyOptimistic] = useOptimistic(
    count.lines,
    (state: Record<string, CountLine>, u: { itemId: string; quantity: number | null }) => {
      const next = { ...state };
      if (u.quantity === null) delete next[u.itemId];
      else next[u.itemId] = { itemId: u.itemId, quantity: u.quantity, countedBy: userName, countedAt: Date.now() };
      return next;
    },
  );

  const finished = count.completedAt !== null;
  const readOnly = finished || !canCount;
  const countedN = count.sheet.filter((r) => lines[r.itemId]).length;

  const groups: { name: string; rows: StockRow[] }[] = [];
  for (const r of count.sheet) {
    const g = r.storageAreaName ?? "No storage area";
    const last = groups.at(-1);
    if (last && last.name === g) last.rows.push(r);
    else groups.push({ name: g, rows: [r] });
  }

  function save(itemId: string, quantity: number | null) {
    setError(null);
    startTransition(async () => {
      applyOptimistic({ itemId, quantity });
      const res = await recordCount({ countId: count.id, itemId, quantity });
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/stock/inventory" className="hover:text-stone-800">
          Inventory
        </Link>
        <ChevronRight className="size-4" />
        <span>Count</span>
      </nav>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">Inventory count</h2>
          <p className="text-stone-500">{formatShopDate(count.date, { year: true })}</p>
        </div>
        {finished ? (
          <Badge tone="green" className="px-3 py-1 text-sm">
            <CircleCheck className="mr-1.5 size-4" /> Finished by {count.completedBy}
          </Badge>
        ) : (
          <span className="text-sm font-medium text-stone-600 tabular-nums">
            {countedN} of {count.sheet.length} counted
          </span>
        )}
      </header>

      {!finished && (
        <p className="mb-4 text-sm text-stone-500">
          Count what&apos;s on the shelf and skip anything you can&apos;t get to. Each number
          saves as you enter it. <InfoTip id="stock.count" />
        </p>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.name}>
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
              {g.name}
            </h3>
            <Card className="divide-y divide-stone-100 overflow-hidden">
              {g.rows.map((r) => (
                <CountRow
                  key={r.itemId}
                  row={r}
                  line={lines[r.itemId]}
                  previous={
                    count.previous[r.itemId]
                      ? {
                          quantity: count.previous[r.itemId].baseQty / r.countFactor,
                          date: count.previous[r.itemId].date,
                        }
                      : null
                  }
                  disabled={readOnly}
                  onSave={(q) => save(r.itemId, q)}
                />
              ))}
            </Card>
          </section>
        ))}
      </div>

      <div className="sticky bottom-16 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/95 p-4 ring-1 ring-stone-200 backdrop-blur lg:bottom-4">
        {finished ? (
          <>
            <p className="text-sm text-stone-600">
              On-hand quantities now start from this count.
            </p>
            <Link href="/stock/orders" className="text-sm font-medium text-brand-700 hover:underline">
              Go to orders
            </Link>
          </>
        ) : !canCount ? (
          <p className="text-sm text-stone-600">Count in progress. Your role can view it but not edit it.</p>
        ) : (
          <>
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => {
                if (confirm("Discard this count? Entered quantities will be lost.")) {
                  startTransition(async () => {
                    const res = await discardCount(count.id);
                    if (res.ok) router.push("/stock/inventory");
                    else setError(res.error);
                  });
                }
              }}
            >
              <Trash2 className="size-4" /> Discard
            </Button>
            <div className="flex items-center gap-3">
              <span className="text-sm text-stone-600">
                {count.sheet.length - countedN > 0
                  ? `${count.sheet.length - countedN} not counted (they keep their last count)`
                  : "Everything counted"}
              </span>
              <Button
                variant="primary"
                size="lg"
                disabled={pending || countedN === 0}
                onClick={() =>
                  startTransition(async () => {
                    const res = await completeCount(count.id);
                    if (!res.ok) setError(res.error);
                  })
                }
              >
                <Check className="size-5" /> Finish count
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CountRow({
  row,
  line,
  previous,
  disabled,
  onSave,
}: {
  row: StockRow;
  line: CountLine | undefined;
  /** Quantity at the previous count, in this item's count unit. */
  previous: { quantity: number; date: string } | null;
  disabled: boolean;
  onSave: (quantity: number | null) => void;
}) {
  const expected = row.onHandBase;
  // The stepper starts from what's entered, else the previous count, else zero.
  const base = line?.quantity ?? previous?.quantity ?? 0;
  const step = (delta: number) => onSave(Math.max(0, Math.round((base + delta) * 100) / 100));
  const stepBtn =
    "flex size-11 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 active:bg-stone-300 disabled:opacity-40";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5", line && "bg-emerald-50/40")}>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md",
          line ? "bg-emerald-600 text-white" : "bg-stone-100 text-transparent",
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      <div className="min-w-40 flex-1">
        <p className="font-medium text-stone-900">{row.name}</p>
        <p className="text-xs text-stone-500">
          {previous ? (
            <span className="font-medium text-stone-700">
              Last count {formatNumber(previous.quantity)} {row.countUnit}
              <span className="font-normal text-stone-500"> ({formatShopDate(previous.date)})</span>
            </span>
          ) : (
            "Not counted before"
          )}
          {expected !== null && ` · Expected ~${formatCount(expected, row.countFactor, row.countUnit)}`}
          {row.parLevel !== null && ` · Par ${row.parLevel}`}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {!line && previous && !disabled && (
          <button
            type="button"
            onClick={() => onSave(previous.quantity)}
            className="mr-1 h-11 rounded-lg px-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            Same as last
          </button>
        )}
        <button
          type="button"
          aria-label={`One less ${row.name}`}
          disabled={disabled || base <= 0}
          onClick={() => step(-1)}
          className={stepBtn}
        >
          <Minus className="size-5" />
        </button>
        <input
          key={`${row.itemId}-${line?.countedAt ?? 0}`}
          aria-label={`${row.name} count`}
          inputMode="decimal"
          disabled={disabled}
          defaultValue={line?.quantity ?? ""}
          placeholder={previous ? formatNumber(previous.quantity) : "0"}
          onBlur={(e) => {
            const raw = e.currentTarget.value.trim();
            const q = raw === "" ? null : Number(raw);
            if (q !== null && (!Number.isFinite(q) || q < 0)) return;
            if (q !== (line?.quantity ?? null)) onSave(q);
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={cn(
            inputClass,
            "h-11 w-20! text-center text-lg font-semibold tabular-nums placeholder:font-normal placeholder:text-stone-300",
          )}
        />
        <button
          type="button"
          aria-label={`One more ${row.name}`}
          disabled={disabled}
          onClick={() => step(1)}
          className={stepBtn}
        >
          <Plus className="size-5" />
        </button>
        <span className="w-14 text-sm text-stone-500">{row.countUnit}</span>
      </div>
    </div>
  );
}
