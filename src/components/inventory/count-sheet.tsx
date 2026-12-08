"use client";

import { ShopDate } from "@/components/local-date";
import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { Check, ChevronRight, CircleCheck, Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { completeCount, discardCount, recordCount } from "@/lib/inventory/actions";
import { formatCount } from "@/core/inventory/format";
import type { CountDetail, CountLine, StockRow } from "@/core/inventory/types";
import { formatNumber } from "@/core/recipes/format";

export function CountSheet({
  count,
  userName,
  canCount,
}: {
  count: CountDetail;
  userName: string;
  canCount: boolean;
}) {
  const t = useT();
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
    const g = r.storageAreaName ?? t("No storage area");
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
        <Link href="/stock/inventory" className="hover:text-stone-800"><Tr text={"Inventory"} /></Link>
        <ChevronRight className="size-4" />
        <span><Tr text={"Count"} /></span>
      </nav>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900"><Tr text={"Inventory count"} /></h2>
          <p className="text-stone-500"><ShopDate date={count.date} year /></p>
        </div>
        {finished ? (
          <Badge tone="green" className="px-3 py-1 text-sm">
            <CircleCheck className="mr-1.5 size-4" />{" "}<Tr text={"Finished by {completedBy}"} vars={{ completedBy: count.completedBy }} /></Badge>
        ) : (
          <span className="text-sm font-medium text-stone-600 tabular-nums"><Tr text={"{countedN} of {length} counted"} vars={{ countedN, length: count.sheet.length }} /></span>
        )}
      </header>

      {!finished && (
        <p className="mb-4 text-sm text-stone-500"><Tr text={"Count what's on the shelf and skip anything you can't get to. Each number saves as you enter it."} />{" "}<InfoTip id="stock.count" />
        </p>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <Tr text={error} />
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

      <div className="sticky bottom-16 mt-4 flex items-center justify-between gap-3 rounded-xl bg-white/95 p-2.5 shadow-sm ring-1 ring-stone-200 backdrop-blur sm:p-4 lg:bottom-4">
        {finished ? (
          <>
            <p className="text-sm text-stone-600"><Tr text={"On-hand quantities now start from this count."} /></p>
            <Link href="/stock/orders" className="text-sm font-medium text-brand-700 hover:underline"><Tr text={"Go to orders"} /></Link>
          </>
        ) : !canCount ? (
          <p className="text-sm text-stone-600"><Tr text={"Count in progress. Your role can view it but not edit it."} /></p>
        ) : (
          <>
            <Button
              variant="ghost"
              disabled={pending}
              aria-label={t("Discard")}
              title={t("Discard")}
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
              <Trash2 className="size-4" /><span className="hidden sm:inline">{" "}<Tr text={"Discard"} /></span></Button>
            <div className="flex min-w-0 items-center gap-3">
              <span className="min-w-0 text-sm text-stone-600">
                <span className="font-semibold whitespace-nowrap text-stone-900 tabular-nums">{t("{counted} of {total} counted", { counted: countedN, total: count.sheet.length })}</span>
                {count.sheet.length - countedN > 0 && (
                  <span className="hidden md:inline"> · {t("the rest keep their last count")}</span>
                )}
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
                <Check className="size-5" />{" "}<Tr text={"Finish count"} /></Button>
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
  const t = useT();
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
            <span className="font-medium text-stone-700"><Tr text={"Last {quantity} {countUnit}"} vars={{ quantity: formatNumber(previous.quantity), countUnit: row.countUnit }} /><span className="hidden font-normal text-stone-500 sm:inline"> (<ShopDate date={previous.date} />)</span>
            </span>
          ) : (
            <Tr text={"Not counted before"} />
          )}
          {expected !== null && ` · ${t("Expected ~{amount}", { amount: formatCount(expected, row.countFactor, row.countUnit) })}`}
          {row.parLevel !== null && ` · ${t("Par {n}", { n: row.parLevel })}`}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {!line && previous && !disabled && (
          <button
            type="button"
            onClick={() => onSave(previous.quantity)}
            title={t("Same as last")}
            className="mr-1 h-11 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap text-brand-700 hover:bg-brand-50"
          ><span className="sm:hidden"><Tr text={"Same"} /></span><span className="hidden sm:inline"><Tr text={"Same as last"} /></span></button>
        )}
        <button
          type="button"
          aria-label={t("One less {item}", { item: row.name })}
          disabled={disabled || base <= 0}
          onClick={() => step(-1)}
          className={stepBtn}
        >
          <Minus className="size-5" />
        </button>
        <input
          key={`${row.itemId}-${line?.countedAt ?? 0}`}
          aria-label={t("{name} count", { name: row.name })}
          data-count
          inputMode="decimal"
          enterKeyHint="next"
          disabled={disabled}
          defaultValue={line?.quantity ?? ""}
          placeholder={previous ? formatNumber(previous.quantity) : "0"}
          onBlur={(e) => {
            const raw = e.currentTarget.value.trim();
            const q = raw === "" ? null : Number(raw);
            if (q !== null && (!Number.isFinite(q) || q < 0)) return;
            if (q !== (line?.quantity ?? null)) onSave(q);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Jump to the next item so a whole shelf can be counted from the keyboard.
            const all = [...document.querySelectorAll<HTMLInputElement>("input[data-count]:not(:disabled)")];
            const next = all[all.indexOf(e.currentTarget) + 1];
            if (next) next.focus();
            else e.currentTarget.blur();
          }}
          className={cn(
            inputClass,
            "h-11 w-20! text-center text-lg font-semibold tabular-nums placeholder:font-normal placeholder:text-stone-300",
          )}
        />
        <button
          type="button"
          aria-label={t("One more {item}", { item: row.name })}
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
