"use client";

import { currencySymbol } from "@/core/currency";
import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  History,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Badge, Button, Card, cn, Field, inputClass } from "@/components/ui";
import { ItemForm } from "@/components/stock/item-form";
import {
  describePack,
  formatMoney,
  formatMoneyPrecise,
  formatPercent,
  packUnitPrice,
} from "@/core/money";
import { ITEM_CATEGORY_LABELS } from "@/core/recipes/constants";
import {
  deleteVendorItem,
  saveVendorItem,
  setItemArchived,
} from "@/lib/stock/actions";
import type { CustomUnitRow, ItemDetail, VendorOption } from "@/core/stock/types";
import { compatibleUnits, convert, customUnitMap } from "@/core/units";

type Pack = ItemDetail["packs"][number];

export function ItemDetailView({
  item,
  vendors,
  customUnits,
  canManage,
  showCosts,
}: {
  item: ItemDetail;
  vendors: VendorOption[];
  customUnits: CustomUnitRow[];
  canManage: boolean;
  showCosts: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [packForm, setPackForm] = useState<Pack | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const costPack =
    item.packs.find((p) => p.preferred) ??
    [...item.packs].sort((a, b) => a.packPrice / a.baseQty - b.packPrice / b.baseQty)[0];

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/stock/items" className="hover:text-stone-800"><Tr text={"Items"} /></Link>
        <ChevronRight className="size-4" />
        <span className="truncate">{item.name}</span>
      </nav>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><Tr text={error} /></p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            {editing ? (
              <ItemForm
                initial={item}
                onCancel={() => setEditing(false)}
                onSaved={() => setEditing(false)}
              />
            ) : (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="mb-1.5 flex flex-wrap gap-1.5">
                      <Badge tone="brand"><Tr text={ITEM_CATEGORY_LABELS[item.category]} /></Badge>
                      {item.archived && <Badge><Tr text={"Archived"} /></Badge>}
                    </div>
                    <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-sm text-stone-500"><Tr text={"Measured in {unit}"} vars={{ unit: item.unit }} /></p>
                  </div>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setEditing(true)}>
                        <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => run(() => setItemArchived(item.id, !item.archived))}
                      >
                        {item.archived ? (
                          <>
                            <ArchiveRestore className="size-4" />{" "}<Tr text={"Restore"} /></>
                        ) : (
                          <>
                            <Archive className="size-4" />{" "}<Tr text={"Archive"} /></>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {item.allergens.length ? (
                    <>
                      <span className="text-sm text-stone-600"><Tr text={"Contains"} /></span>
                      {item.allergens.map((a) => (
                        <Badge key={a} tone="red">
                          <Tr text={a} />
                        </Badge>
                      ))}
                    </>
                  ) : (
                    <span className="text-sm text-stone-500"><Tr text={"No major allergens listed."} /></span>
                  )}
                </div>
                {item.notes && (
                  <p className="mt-3 text-sm whitespace-pre-line text-stone-600">{item.notes}</p>
                )}
              </>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-3">
              <div>
                <h2 className="font-semibold text-stone-900"><Tr text={"Vendors & prices"} /></h2>
                {showCosts && item.costExempt && (
                  <p className="text-sm text-stone-500"><Tr text={"Not costed: recipes count this item as free."} /></p>
                )}
                {showCosts && !item.costExempt && costPack && (
                  <p className="text-sm text-stone-500"><Tr text={"Recipes use"} />{" "}
                    <strong className="font-semibold text-stone-800">
                      {packUnitPrice(costPack)}
                    </strong>{" "}<Tr text={"from {vendorName}"} vars={{ vendorName: costPack.vendorName }} />{item.packs.length > 1 &&
                      (costPack.preferred ? <Tr text={" (preferred)"} /> : <Tr text={" (cheapest)"} />)}
                    .
                  </p>
                )}
              </div>
              {canManage && packForm === null && (
                <Button size="sm" onClick={() => setPackForm("new")} disabled={!vendors.length}>
                  <Plus className="size-4" />{" "}<Tr text={"Add vendor"} /></Button>
              )}
            </div>

            {!vendors.length && canManage && (
              <p className="px-5 py-3 text-sm text-stone-500">
                <Link href="/stock/vendors/new" className="font-medium text-brand-700 hover:underline"><Tr text={"Add a vendor"} /></Link>{" "}<Tr text={"first, then come back to add their price."} /></p>
            )}

            {packForm !== null && (
              <div className="border-b border-stone-100 bg-stone-50/70 p-5">
                <PackForm
                  item={item}
                  pack={packForm === "new" ? null : packForm}
                  vendors={vendors}
                  customUnits={customUnits}
                  onDone={() => setPackForm(null)}
                />
              </div>
            )}

            {item.packs.length === 0 && packForm === null ? (
              <p className="px-5 py-6 text-sm text-stone-500"><Tr text={"No vendors yet. Add one with its pack size and price to cost recipes that use this item."} /></p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {item.packs.map((p) => (
                  <PackRow
                    key={p.id}
                    pack={p}
                    canManage={canManage}
                    showCosts={showCosts}
                    pending={pending}
                    onEdit={() => setPackForm(p)}
                    onPrefer={() =>
                      run(() =>
                        saveVendorItem({
                          id: p.id,
                          itemId: item.id,
                          vendorId: p.vendorId,
                          sku: p.sku,
                          packCount: p.packCount,
                          innerSize: p.innerSize,
                          innerUnit: p.innerUnit,
                          packPrice: p.packPrice,
                          preferred: true,
                        }),
                      )
                    }
                    onDelete={() => {
                      if (confirm(`Remove ${p.vendorName} from ${item.name}?`)) {
                        run(() => deleteVendorItem(p.id));
                      }
                    }}
                  />
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside>
          <Card className="p-4">
            <h2 className="mb-2 text-sm font-semibold text-stone-900">{item.usedIn.length === 1 ? <Tr text={"Used in {length} recipe"} vars={{ length: item.usedIn.length }} /> : <Tr text={"Used in {length} recipes"} vars={{ length: item.usedIn.length }} />}
            </h2>
            {item.usedIn.length ? (
              <ul className="space-y-1">
                {item.usedIn.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/recipes/${r.id}`}
                      className="text-sm text-brand-700 hover:text-brand-900 hover:underline"
                    >
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-stone-500"><Tr text={"Not in any recipe yet."} /></p>
            )}
            {showCosts && item.usedIn.length > 0 && (
              <p className="mt-3 text-xs text-stone-500"><Tr text={"A price change here updates the cost of each of these."} /></p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function PackRow({
  pack: p,
  canManage,
  showCosts,
  pending,
  onEdit,
  onPrefer,
  onDelete,
}: {
  pack: Pack;
  canManage: boolean;
  showCosts: boolean;
  pending: boolean;
  onEdit: () => void;
  onPrefer: () => void;
  onDelete: () => void;
}) {
  const [showHistory, setShowHistory] = useState(false);
  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href={`/stock/vendors/${p.vendorId}`}
              className="font-medium text-stone-900 hover:text-brand-800 hover:underline"
            >
              {p.vendorName}
            </Link>
            {p.preferred && (
              <Badge tone="brand">
                <Star className="mr-1 size-3 fill-current" />{" "}<Tr text={"Preferred"} /></Badge>
            )}
          </div>
          <p className="text-sm text-stone-500">
            {describePack(p)}
            {p.sku && <span className="ml-2 font-mono text-xs">#{p.sku}</span>}
          </p>
        </div>
        {showCosts && (
          <div className="text-right">
            <p className="font-semibold text-stone-900 tabular-nums">{formatMoney(p.packPrice)}</p>
            <p className="text-xs text-stone-500 tabular-nums">{packUnitPrice(p)}</p>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {showCosts && p.history.length > 1 && (
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
          >
            <History className="size-3.5" />{" "}<Tr text={"Price history ({length})"} vars={{ length: p.history.length }} /></button>
        )}
        {canManage && (
          <>
            {!p.preferred && (
              <button
                type="button"
                onClick={onPrefer}
                disabled={pending}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
              >
                <Star className="size-3.5" />{" "}<Tr text={"Make preferred"} /></button>
            )}
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              <Pencil className="size-3.5" />{" "}<Tr text={"Edit"} /></button>
            <button
              type="button"
              onClick={onDelete}
              disabled={pending}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="size-3.5" />{" "}<Tr text={"Remove"} /></button>
          </>
        )}
      </div>
      {showHistory && (
        <ol className="mt-2 space-y-1 rounded-lg bg-stone-50 px-3 py-2 text-sm">
          {p.history.map((h, i) => {
            const prev = p.history[i + 1];
            const change = prev ? (h.price - prev.price) / prev.price : null;
            return (
              <li key={h.recordedAt + "-" + i} className="flex justify-between gap-4 tabular-nums">
                <span className="text-stone-500">
                  <LocalDate value={h.recordedAt} options={{
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }} />
                </span>
                <span>
                  {formatMoney(h.price)}
                  {change !== null && change !== 0 && (
                    <span className={cn("ml-2 text-xs", change > 0 ? "text-red-600" : "text-emerald-700")}>
                      {change > 0 ? "+" : ""}
                      {formatPercent(change, 1)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </li>
  );
}

function PackForm({
  item,
  pack,
  vendors,
  customUnits,
  onDone,
}: {
  item: ItemDetail;
  pack: Pack | null;
  vendors: VendorOption[];
  customUnits: CustomUnitRow[];
  onDone: () => void;
}) {
  const t = useT();
  const units = useMemo(() => customUnitMap(customUnits), [customUnits]);
  const unitChoices = useMemo(() => {
    const list = compatibleUnits(item.unit, units);
    return pack && !list.includes(pack.innerUnit) ? [pack.innerUnit, ...list] : list;
  }, [item.unit, units, pack]);

  const [vendorId, setVendorId] = useState(pack?.vendorId ?? vendors[0]?.id ?? "");
  const [sku, setSku] = useState(pack?.sku ?? "");
  const [packCount, setPackCount] = useState(String(pack?.packCount ?? 1));
  const [innerSize, setInnerSize] = useState(pack ? String(pack.innerSize) : "");
  const [innerUnit, setInnerUnit] = useState(pack?.innerUnit ?? unitChoices[0] ?? item.unit);
  const [packPrice, setPackPrice] = useState(pack ? String(pack.packPrice) : "");
  const [preferred, setPreferred] = useState(pack?.preferred ?? item.packs.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const count = Number(packCount);
  const size = Number(innerSize);
  const price = Number(packPrice);
  const baseQty =
    count > 0 && size > 0 ? convert(count * size, innerUnit, item.unit, units) : null;
  const preview =
    baseQty && price >= 0 && packPrice !== ""
      ? t("{price} per {unit}", { price: formatMoneyPrecise(price / baseQty), unit: item.unit })
      : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveVendorItem({
        id: pack?.id,
        itemId: item.id,
        vendorId,
        sku,
        packCount: count,
        innerSize: size,
        innerUnit,
        packPrice: price,
        preferred,
      });
      if (res.ok) onDone();
      else setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="font-medium text-stone-900">{pack ? <Tr text={"Edit vendor price"} /> : <Tr text={"Add a vendor"} />}</h3>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><Tr text={error} /></p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Vendor")}>
          <select
            className={inputClass}
            value={vendorId}
            onChange={(e) => setVendorId(e.target.value)}
          >
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Vendor item # (optional)")}>
          <input className={inputClass} value={sku} onChange={(e) => setSku(e.target.value)} />
        </Field>
      </div>
      <div>
        <span className="mb-1 block text-sm font-medium text-stone-700"><Tr text={"Pack size"} /></span>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            aria-label={t("Units per pack")}
            className={cn(inputClass, "w-20! text-right")}
            inputMode="decimal"
            value={packCount}
            onChange={(e) => setPackCount(e.target.value)}
          />
          <span className="text-stone-500">×</span>
          <input
            aria-label={t("Size of each unit")}
            className={cn(inputClass, "w-24! text-right")}
            inputMode="decimal"
            placeholder={t("e.g. 32")}
            value={innerSize}
            onChange={(e) => setInnerSize(e.target.value)}
          />
          <select
            aria-label={t("Unit")}
            className={cn(inputClass, "w-28!")}
            value={innerUnit}
            onChange={(e) => setInnerUnit(e.target.value)}
          >
            {unitChoices.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </div>
        <p className="mt-1 text-xs text-stone-500"><Tr text={"e.g. a case of 12 × 32 fl oz, or 1 × 5 lb."} />{baseQty !== null && size > 0 && (
            <>{" "}<Tr text={"That's"} />{" "}{Math.round(baseQty * 100) / 100}{" "}<Tr text={"{unit} per pack."} vars={{ unit: item.unit }} /></>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <Field label={t("Pack price ({symbol})", { symbol: currencySymbol() })}>
          <input
            className={cn(inputClass, "w-32!")}
            inputMode="decimal"
            placeholder="0.00"
            value={packPrice}
            onChange={(e) => setPackPrice(e.target.value)}
          />
        </Field>
        {preview && <p className="pb-2 text-sm text-stone-600">= {preview}</p>}
      </div>
      <label className="flex items-center gap-2 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={preferred}
          onChange={(e) => setPreferred(e.target.checked)}
          className="size-4 accent-brand-700"
        /><Tr text={"Preferred vendor (recipes are costed with this price)"} /></label>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}><Tr text={"Cancel"} /></Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? <Tr text={"Saving…"} /> : <Tr text={"Save price"} />}
        </Button>
      </div>
    </form>
  );
}
