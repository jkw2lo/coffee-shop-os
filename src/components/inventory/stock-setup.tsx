"use client";

import { InfoTip } from "@/components/info-tip";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Button, Card, cn, inputClass } from "@/components/ui";
import {
  deleteStorageArea,
  moveStorageArea,
  saveStockSettings,
  saveStorageArea,
} from "@/lib/inventory/actions";
import type { StockRow, StorageAreaRow } from "@/lib/inventory/types";
import { formatNumber } from "@/lib/recipes/format";

type UnitOption = { key: string; label: string; unit: string; factor: number };

/** Ways an item can be counted: its base unit, a whole pack, or one unit of a pack. */
function unitOptions(row: StockRow): UnitOption[] {
  const opts: UnitOption[] = [
    { key: "base", label: `${row.unit} (base unit)`, unit: row.unit, factor: 1 },
  ];
  for (const p of row.packs) {
    if (p.packCount > 1) {
      opts.push({
        key: `case-${p.vendorItemId}`,
        label: `case (${p.description}) · ${p.vendorName}`,
        unit: "case",
        factor: p.baseQty,
      });
      opts.push({
        key: `unit-${p.vendorItemId}`,
        label: `unit (${formatNumber(p.innerSize)} ${p.innerUnit})`,
        unit: "unit",
        factor: p.baseQty / p.packCount,
      });
    } else {
      opts.push({
        key: `pack-${p.vendorItemId}`,
        label: `${p.innerUnit === row.unit ? "pack" : "bag"} (${p.description}) · ${p.vendorName}`,
        unit: p.innerUnit === row.unit ? "pack" : "bag",
        factor: p.baseQty,
      });
    }
  }
  return opts;
}

export function StockSetup({ rows, areas }: { rows: StockRow[]; areas: StorageAreaRow[] }) {
  const [showUntracked, setShowUntracked] = useState(false);
  const shown = rows.filter((r) => showUntracked || r.tracked);
  const areaIndex = new Map(areas.map((a, i) => [a.id, i]));
  const sorted = [...shown].sort(
    (a, b) =>
      (areaIndex.get(a.storageAreaId ?? "") ?? 999) - (areaIndex.get(b.storageAreaId ?? "") ?? 999) ||
      a.shelfOrder - b.shelfOrder ||
      a.name.localeCompare(b.name),
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Choose how each item is counted and the par level to restock to. Changes save
            automatically. <InfoTip id="stock.pars" />
          </p>
          <label className="flex shrink-0 items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={showUntracked}
              onChange={(e) => setShowUntracked(e.target.checked)}
              className="size-4 accent-brand-700"
            />
            Show untracked
          </label>
        </div>
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-3 py-2 font-medium">Count</th>
                <th className="px-3 py-2 font-medium">Item</th>
                <th className="px-3 py-2 font-medium">Storage area</th>
                <th className="px-3 py-2 font-medium">Counted in</th>
                <th className="px-3 py-2 font-medium">Par</th>
                <th className="w-8 px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.map((r) => (
                <SetupRow key={r.itemId} row={r} areas={areas} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <StorageAreasCard areas={areas} />
    </div>
  );
}

function SetupRow({ row, areas }: { row: StockRow; areas: StorageAreaRow[] }) {
  const options = useMemo(() => unitOptions(row), [row]);
  const current =
    options.find((o) => o.unit === row.countUnit && Math.abs(o.factor - row.countFactor) < 1e-6) ??
    null;
  const [tracked, setTracked] = useState(row.tracked);
  const [areaId, setAreaId] = useState(row.storageAreaId ?? "");
  const [unitKey, setUnitKey] = useState(current?.key ?? "custom");
  const [customUnit, setCustomUnit] = useState(row.countUnit);
  const [customFactor, setCustomFactor] = useState(String(row.countFactor));
  const [par, setPar] = useState(row.parLevel?.toString() ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function save(next: Partial<{ tracked: boolean; areaId: string; unitKey: string; customUnit: string; customFactor: string; par: string }>) {
    const v = { tracked, areaId, unitKey, customUnit, customFactor, par, ...next };
    const opt = options.find((o) => o.key === v.unitKey);
    const countUnit = opt ? opt.unit : v.customUnit;
    const countFactor = opt ? opt.factor : Number(v.customFactor);
    const parLevel = v.par.trim() === "" ? null : Number(v.par);
    if (parLevel !== null && (!Number.isFinite(parLevel) || parLevel < 0)) {
      setState("error");
      setError("Par must be a number");
      return;
    }
    setState("saving");
    setError(null);
    startTransition(async () => {
      const res = await saveStockSettings({
        itemId: row.itemId,
        tracked: v.tracked,
        storageAreaId: v.areaId || null,
        shelfOrder: row.shelfOrder,
        countUnit,
        countFactor,
        parLevel,
      });
      if (res.ok) setState("saved");
      else {
        setState("error");
        setError(res.error);
      }
    });
  }

  const selectedUnit = options.find((o) => o.key === unitKey)?.unit ?? customUnit;

  return (
    <tr className={cn("align-top", !tracked && "bg-stone-50/60 text-stone-400")}>
      <td className="px-3 py-2">
        <input
          type="checkbox"
          aria-label={`Count ${row.name}`}
          checked={tracked}
          onChange={(e) => {
            setTracked(e.target.checked);
            save({ tracked: e.target.checked });
          }}
          className="mt-2 size-4 accent-brand-700"
        />
      </td>
      <td className="px-3 py-2">
        <span className={cn("block pt-1.5 font-medium", tracked ? "text-stone-900" : "text-stone-400")}>
          {row.name}
        </span>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </td>
      <td className="px-3 py-2">
        <select
          aria-label={`${row.name} storage area`}
          value={areaId}
          disabled={!tracked}
          onChange={(e) => {
            setAreaId(e.target.value);
            save({ areaId: e.target.value });
          }}
          className={cn(inputClass, "w-40!")}
        >
          <option value="">No area</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select
          aria-label={`${row.name} count unit`}
          value={unitKey}
          disabled={!tracked}
          onChange={(e) => {
            setUnitKey(e.target.value);
            if (e.target.value !== "custom") save({ unitKey: e.target.value });
          }}
          className={cn(inputClass, "w-64!")}
        >
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
          <option value="custom">Other…</option>
        </select>
        {unitKey === "custom" && tracked && (
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-600">
            1
            <input
              aria-label={`${row.name} custom unit name`}
              value={customUnit}
              onChange={(e) => setCustomUnit(e.target.value)}
              onBlur={() => save({})}
              placeholder="tub"
              className={cn(inputClass, "w-20! py-1 text-xs")}
            />
            =
            <input
              aria-label={`${row.name} custom unit size`}
              value={customFactor}
              inputMode="decimal"
              onChange={(e) => setCustomFactor(e.target.value)}
              onBlur={() => save({})}
              className={cn(inputClass, "w-20! py-1 text-right text-xs")}
            />
            {row.unit}
          </div>
        )}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-1.5">
          <input
            aria-label={`${row.name} par level`}
            value={par}
            inputMode="decimal"
            disabled={!tracked}
            placeholder="—"
            onChange={(e) => setPar(e.target.value)}
            onBlur={() => {
              if (par !== (row.parLevel?.toString() ?? "")) save({});
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={cn(inputClass, "w-20! text-right tabular-nums")}
          />
          <span className="text-xs text-stone-500">{selectedUnit}</span>
        </div>
      </td>
      <td className="px-2 py-2">
        {state === "saved" && <Check className="mt-2 size-4 text-emerald-600" aria-label="Saved" />}
      </td>
    </tr>
  );
}

function StorageAreasCard({ areas }: { areas: StorageAreaRow[] }) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setError(null);
        after?.();
      } else setError(res.error ?? "Something went wrong.");
    });

  return (
    <Card className="h-fit p-4">
      <h2 className="font-semibold text-stone-900">Storage areas</h2>
      <p className="mb-3 text-sm text-stone-500">
        In the order you walk them. Count sheets follow this order.
      </p>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <ol className="mb-3 space-y-1">
        {areas.map((a, i) => (
          <li key={a.id} className="flex items-center gap-1 rounded-lg bg-stone-50 px-2 py-1.5 ring-1 ring-stone-200">
            <span className="w-5 text-xs text-stone-400">{i + 1}</span>
            {editing === a.id ? (
              <form
                className="flex flex-1 items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => saveStorageArea({ id: a.id, name: editName }), () => setEditing(null));
                }}
              >
                <input
                  aria-label="Area name"
                  value={editName}
                  autoFocus
                  onChange={(e) => setEditName(e.target.value)}
                  className={cn(inputClass, "py-1")}
                />
                <Button type="submit" size="sm" disabled={pending}>
                  Save
                </Button>
              </form>
            ) : (
              <>
                <span className="flex-1 text-sm text-stone-800">{a.name}</span>
                <button
                  type="button"
                  aria-label={`Move ${a.name} up`}
                  disabled={i === 0 || pending}
                  onClick={() => run(() => moveStorageArea(a.id, -1))}
                  className="rounded p-1 text-stone-400 hover:bg-stone-200 disabled:opacity-30"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${a.name} down`}
                  disabled={i === areas.length - 1 || pending}
                  onClick={() => run(() => moveStorageArea(a.id, 1))}
                  className="rounded p-1 text-stone-400 hover:bg-stone-200 disabled:opacity-30"
                >
                  <ArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Rename ${a.name}`}
                  onClick={() => {
                    setEditing(a.id);
                    setEditName(a.name);
                  }}
                  className="rounded p-1 text-stone-400 hover:bg-stone-200"
                >
                  <Pencil className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${a.name}`}
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Delete "${a.name}"? Items in it move to No area.`)) {
                      run(() => deleteStorageArea(a.id));
                    }
                  }}
                  className="rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-red-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </>
            )}
          </li>
        ))}
      </ol>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveStorageArea({ name }), () => setName(""));
        }}
      >
        <input
          aria-label="New storage area"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Walk-in"
          className={inputClass}
        />
        <Button type="submit" disabled={pending || !name.trim()}>
          <Plus className="size-4" /> Add
        </Button>
      </form>
    </Card>
  );
}
