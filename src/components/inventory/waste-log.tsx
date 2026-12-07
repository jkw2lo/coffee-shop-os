"use client";

import { ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { InfoTip } from "@/components/info-tip";
import { Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { WASTE_REASONS, type WasteReason } from "@/db/schema";
import { Button, Card, cn, EmptyState, Field, inputClass } from "@/components/ui";
import { deleteWaste, logWaste } from "@/lib/inventory/actions";
import type { WasteRow } from "@/lib/inventory/types";
import { formatMoney } from "@/lib/money";
import { formatNumber } from "@/lib/recipes/format";

export const REASON_LABELS: Record<WasteReason, string> = {
  expired: "Expired",
  spoiled: "Spoiled",
  dropped: "Dropped / spilled",
  remade: "Remade drink",
  comp: "Comped",
  training: "Training",
  other: "Other",
};

export type WasteOption = {
  value: string; // "item:<id>" | "recipe:<id>"
  label: string;
  group: "Ingredients" | "Packaging" | "Recipes";
  units: string[];
};

export function WasteLog({
  options,
  entries,
  weekStart,
  canDelete,
  canLog,
  showCosts,
}: {
  options: WasteOption[];
  entries: WasteRow[];
  weekStart: string;
  canDelete: boolean;
  canLog: boolean;
  showCosts: boolean;
}) {
  const t = useT();
  const [ref, setRef] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [reason, setReason] = useState<WasteReason>("expired");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const option = options.find((o) => o.value === ref);

  // What this shop logs most, with its usual amount, unit and reason: one tap fills the form.
  const favourites = useMemo(() => {
    const byRef = new Map<string, { count: number; quantity: number; unit: string; reason: WasteReason }>();
    for (const e of entries) {
      const key = e.itemId ? `item:${e.itemId}` : e.recipeId ? `recipe:${e.recipeId}` : null;
      if (!key || !options.some((o) => o.value === key)) continue;
      const prev = byRef.get(key);
      if (prev) prev.count++;
      else byRef.set(key, { count: 1, quantity: e.quantity, unit: e.unit, reason: e.reason });
    }
    return [...byRef]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([value, f]) => ({ value, ...f, label: options.find((o) => o.value === value)!.label }));
  }, [entries, options]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(quantity);
    if (!option || !Number.isFinite(q) || q <= 0) {
      setMessage({ tone: "error", text: t("Pick what was wasted and how much.") });
      return;
    }
    const [kind, id] = ref.split(":");
    startTransition(async () => {
      const res = await logWaste({
        itemId: kind === "item" ? id : null,
        recipeId: kind === "recipe" ? id : null,
        quantity: q,
        unit: unit || option.units[0],
        reason,
        note,
      });
      if (res.ok) {
        setMessage({
          tone: "ok",
          text:
            showCosts && res.data.value !== null
              ? t("Logged {amount} {unit} {name} ({value}).", { amount: formatNumber(q), unit: unit || option.units[0], name: option.label, value: formatMoney(res.data.value) })
              : t("Logged {amount} {unit} {name}.", { amount: formatNumber(q), unit: unit || option.units[0], name: option.label }),
        });
        setQuantity("");
        setNote("");
      } else setMessage({ tone: "error", text: res.error });
    });
  }

  const totals = useMemo(() => {
    const week = entries.filter((e) => e.date >= weekStart);
    const byReason = new Map<WasteReason, number>();
    for (const e of entries) byReason.set(e.reason, (byReason.get(e.reason) ?? 0) + (e.value ?? 0));
    return {
      week: week.reduce((s, e) => s + (e.value ?? 0), 0),
      month: entries.reduce((s, e) => s + (e.value ?? 0), 0),
      byReason: [...byReason].sort((a, b) => b[1] - a[1]),
      unpriced: entries.filter((e) => e.value === null).length,
    };
  }, [entries, weekStart]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        {canLog && (
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Log waste"} />{" "}<InfoTip id="stock.waste" /></h2>
          <form onSubmit={submit} className="space-y-4">
            {favourites.length > 0 && (
              <div>
                <p className="mb-1.5 text-sm font-medium text-stone-700">{t("Often logged")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {favourites.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => {
                        setRef(f.value);
                        setUnit(f.unit);
                        setQuantity(String(f.quantity));
                        setReason(f.reason);
                        setMessage(null);
                      }}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-sm ring-1 ring-inset touch:py-2",
                        ref === f.value ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50",
                      )}
                    >
                      {f.label} · {formatNumber(f.quantity)} {f.unit}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Field label={t("What")}>
              <select
                className={inputClass}
                value={ref}
                onChange={(e) => {
                  setRef(e.target.value);
                  setUnit(options.find((o) => o.value === e.target.value)?.units[0] ?? "");
                }}
              >
                <option value="">{t("Choose an item or recipe…")}</option>
                {(["Ingredients", "Packaging", "Recipes"] as const).map((g) => (
                  <optgroup key={g} label={t(g)}>
                    {options
                      .filter((o) => o.group === g)
                      .map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <div className="flex flex-wrap gap-3">
              <Field label={t("How much")}>
                <div className="flex items-center gap-1.5">
                  <input
                    className={cn(inputClass, "w-24! text-right")}
                    inputMode="decimal"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                  {[1, 2, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuantity(String(n))}
                      className="h-10 min-w-10 rounded-lg bg-stone-100 px-2 text-sm font-semibold text-stone-700 hover:bg-stone-200 touch:h-11 touch:min-w-11"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t("Unit")}>
                <select
                  className={cn(inputClass, "w-36!")}
                  value={unit}
                  disabled={!option}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {(option?.units ?? []).map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </Field>
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-stone-700"><Tr text={"Reason"} /></legend>
              <div className="flex flex-wrap gap-1.5">
                {WASTE_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={reason === r}
                    onClick={() => setReason(r)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset",
                      reason === r
                        ? "bg-brand-800 text-white ring-brand-800"
                        : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
                    )}
                  >
                    <Tr text={REASON_LABELS[r]} />
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label={t("Note (optional)")}>
              <input
                className={inputClass}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("e.g. Fridge door left open overnight")}
              />
            </Field>
            {message && (
              <p
                className={cn(
                  "rounded-lg px-3 py-2 text-sm",
                  message.tone === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700",
                )}
              >
                <Tr text={message.text} />
              </p>
            )}
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Tr text={"Logging…"} /> : <Tr text={"Log waste"} />}
            </Button>
          </form>
        </Card>
        )}

        <section>
          <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Last 30 days"} /></h2>
          {entries.length === 0 ? (
            <EmptyState title={t("Nothing logged")} description={t("Waste you log appears here.")} />
          ) : (
            <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                    <th className="px-4 py-2 font-medium"><Tr text={"Date"} /></th>
                    <th className="px-3 py-2 font-medium"><Tr text={"What"} /></th>
                    <th className="px-3 py-2 font-medium"><Tr text={"Reason"} /></th>
                    {showCosts && <th className="px-3 py-2 text-right font-medium"><Tr text={"Cost"} /></th>}
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {entries.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-2 whitespace-nowrap text-stone-600">
                        <ShopDate date={e.date} />
                        <span className="block text-xs text-stone-400">{e.recordedBy}</span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="text-stone-900">
                          {formatNumber(e.quantity)} {e.unit} {e.name}
                        </span>
                        {e.note && <span className="block text-xs text-stone-500">{e.note}</span>}
                      </td>
                      <td className="px-3 py-2 text-stone-600"><Tr text={REASON_LABELS[e.reason]} /></td>
                      {showCosts && (
                        <td className="px-3 py-2 text-right tabular-nums">
                          {e.value === null ? <span className="text-stone-400">—</span> : formatMoney(e.value)}
                        </td>
                      )}
                      <td className="px-2 py-2">
                        {canDelete && (
                          <DeleteButton id={e.id} label={`${e.quantity} ${e.unit} ${e.name}`} />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {showCosts && (
        <aside>
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-stone-900"><Tr text={"Waste cost"} /></h2>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs text-stone-500"><Tr text={"This week"} /></dt>
                <dd className="text-xl font-semibold text-stone-900 tabular-nums">{formatMoney(totals.week)}</dd>
              </div>
              <div className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs text-stone-500"><Tr text={"Last 30 days"} /></dt>
                <dd className="text-xl font-semibold text-stone-900 tabular-nums">{formatMoney(totals.month)}</dd>
              </div>
            </dl>
            {totals.byReason.length > 0 && (
              <ul className="mt-4 space-y-2">
                {totals.byReason.map(([r, v]) => (
                  <li key={r} className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-stone-600"><Tr text={REASON_LABELS[r]} /></span>
                      <span className="font-medium tabular-nums">{formatMoney(v)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${totals.month ? (v / totals.month) * 100 : 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {totals.unpriced > 0 && (
              <p className="mt-3 text-xs text-stone-500">{totals.unpriced === 1 ? <Tr text={"{n} entry has no price and isn't in these totals."} vars={{ n: totals.unpriced }} /> : <Tr text={"{n} entries have no price and aren't in these totals."} vars={{ n: totals.unpriced }} />}</p>
            )}
          </Card>
        </aside>
      )}
    </div>
  );
}

function DeleteButton({ id, label }: { id: string; label: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={t("Delete {label}", { label })}
      disabled={pending}
      onClick={() => {
        if (confirm(t("Delete \"{label}\" from the waste log?", { label }))) {
          startTransition(async () => void (await deleteWaste(id)));
        }
      }}
      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
    >
      <Trash2 className="size-4" />
    </button>
  );
}
