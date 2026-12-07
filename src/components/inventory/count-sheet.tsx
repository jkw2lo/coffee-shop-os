"use client";

import { Check, ChevronRight, CircleCheck, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { completeCount, discardCount, recordCount } from "@/lib/inventory/actions";
import { formatCount } from "@/lib/inventory/format";
import type { CountDetail, CountLine, StockRow } from "@/lib/inventory/types";
import { useStaffName } from "@/lib/playbook/staff-name";
import { formatShopDate } from "@/lib/playbook/time";

export function CountSheet({ count }: { count: CountDetail }) {
  const router = useRouter();
  const [name, setName] = useStaffName();
  const [editingName, setEditingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lines, applyOptimistic] = useOptimistic(
    count.lines,
    (state: Record<string, CountLine>, u: { itemId: string; quantity: number | null }) => {
      const next = { ...state };
      if (u.quantity === null) delete next[u.itemId];
      else next[u.itemId] = { itemId: u.itemId, quantity: u.quantity, countedBy: name, countedAt: Date.now() };
      return next;
    },
  );

  const finished = count.completedAt !== null;
  const countedN = count.sheet.filter((r) => lines[r.itemId]).length;
  const needsName = !name.trim();

  const groups: { name: string; rows: StockRow[] }[] = [];
  for (const r of count.sheet) {
    const g = r.storageAreaName ?? "No storage area";
    const last = groups.at(-1);
    if (last && last.name === g) last.rows.push(r);
    else groups.push({ name: g, rows: [r] });
  }

  function save(itemId: string, quantity: number | null) {
    if (needsName) {
      setEditingName(true);
      setError("Add your name first so the count shows who did it.");
      return;
    }
    setError(null);
    startTransition(async () => {
      applyOptimistic({ itemId, quantity });
      const res = await recordCount({ countId: count.id, itemId, quantity, by: name });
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
              <label htmlFor="counter-name" className="text-sm text-stone-600">
                Who&apos;s counting?
              </label>
              <input
                id="counter-name"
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
              Counting as <strong className="text-stone-900">{name}</strong>{" "}
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="ml-1 text-brand-700 hover:underline"
              >
                Not you?
              </button>
            </span>
          )}
          <span className="ml-auto text-xs text-stone-500">
            Count what&apos;s on the shelf. Skip anything you can&apos;t get to.
          </span>
        </div>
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
                  disabled={finished}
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
                disabled={pending || countedN === 0 || needsName}
                onClick={() =>
                  startTransition(async () => {
                    const res = await completeCount(count.id, name);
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
  disabled,
  onSave,
}: {
  row: StockRow;
  line: CountLine | undefined;
  disabled: boolean;
  onSave: (quantity: number | null) => void;
}) {
  const expected = row.onHandBase;
  return (
    <div className={cn("flex items-center gap-3 px-4 py-2.5", line && "bg-emerald-50/40")}>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md",
          line ? "bg-emerald-600 text-white" : "bg-stone-100 text-transparent",
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-stone-900">{row.name}</p>
        <p className="text-xs text-stone-500">
          {expected !== null && `Expected ~${formatCount(expected, row.countFactor, row.countUnit)}`}
          {expected !== null && row.parLevel !== null && " · "}
          {row.parLevel !== null && `Par ${row.parLevel}`}
        </p>
      </div>
      <input
        key={`${row.itemId}-${line?.countedAt ?? 0}`}
        aria-label={`${row.name} count`}
        inputMode="decimal"
        disabled={disabled}
        defaultValue={line?.quantity ?? ""}
        onBlur={(e) => {
          const raw = e.currentTarget.value.trim();
          const q = raw === "" ? null : Number(raw);
          if (q !== null && (!Number.isFinite(q) || q < 0)) return;
          if (q !== (line?.quantity ?? null)) onSave(q);
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className={cn(inputClass, "h-11 w-24! text-right text-lg font-semibold tabular-nums")}
      />
      <span className="w-14 text-sm text-stone-500">{row.countUnit}</span>
    </div>
  );
}
