"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { AlertCircle, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ITEM_CATEGORIES, type ItemCategory } from "@/db/schema";
import { Badge, cn, EmptyState, inputClass } from "@/components/ui";
import { describePack, formatMoney, packUnitPrice } from "@/core/money";
import { ITEM_CATEGORY_LABELS } from "@/core/recipes/constants";
import type { ItemListEntry } from "@/core/stock/types";

type Filter = "all" | ItemCategory | "unpriced";

export function ItemTable({
  items,
  showCosts,
}: {
  items: ItemListEntry[];
  showCosts: boolean;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showArchived, setShowArchived] = useState(false);

  const live = items.filter((i) => !i.archived);
  const unpricedUsed = live.filter(
    (i) => !i.costPack && !i.costExempt && i.usedInCount > 0,
  ).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (i.archived !== showArchived) return false;
      if (filter === "unpriced" && (i.costPack || i.costExempt)) return false;
      if (filter !== "all" && filter !== "unpriced" && i.category !== filter) return false;
      return !q || i.name.toLowerCase().includes(q) || i.costPack?.vendorName.toLowerCase().includes(q);
    });
  }, [items, query, filter, showArchived]);

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: live.length },
    ...ITEM_CATEGORIES.map((c) => ({
      key: c as Filter,
      label: t(ITEM_CATEGORY_LABELS[c]),
      count: live.filter((i) => i.category === c).length,
    })),
    ...(showCosts
      ? [{ key: "unpriced" as Filter, label: "No price", count: live.filter((i) => !i.costPack && !i.costExempt).length }]
      : []),
  ];

  return (
    <div>
      {showCosts && unpricedUsed > 0 && (
        <button
          type="button"
          onClick={() => setFilter("unpriced")}
          className="mb-4 flex w-full items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-left text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100/70"
        >
          <AlertCircle className="size-4 shrink-0" />{unpricedUsed === 1 ? <Tr text={"{n} item is used in recipes but has no price, so those recipes can't be fully costed."} vars={{ n: unpricedUsed }} /> : <Tr text={"{n} items are used in recipes but have no price, so those recipes can't be fully costed."} vars={{ n: unpricedUsed }} />}<span className="ml-auto font-medium"><Tr text={"Show"} /></span>
        </button>
      )}

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search items or vendors")}
            aria-label={t("Search items")}
            className={cn(inputClass, "h-10 pl-9")}
          />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-stone-200/60 p-1">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                filter === f.key
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              {t(f.label)}
              <span className="ml-1.5 text-stone-400">{f.count}</span>
            </button>
          ))}
        </div>
        {items.length > live.length && (
          <label className="flex items-center gap-2 text-sm text-stone-600 md:ml-auto">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="size-4 accent-brand-700"
            /><Tr text={"Archived ("} />{items.length - live.length})
          </label>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t("No items match")} description={t("Try a different search or filter.")} />
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-4 py-2.5 font-medium"><Tr text={"Item"} /></th>
                <th className="px-3 py-2.5 font-medium"><Tr text={"Vendor"} /></th>
                <th className="px-3 py-2.5 font-medium"><Tr text={"Pack"} /></th>
                {showCosts && (
                  <>
                    <th className="px-3 py-2.5 text-right font-medium"><Tr text={"Pack price"} /></th>
                    <th className="px-3 py-2.5 text-right font-medium"><Tr text={"Unit price"} /></th>
                  </>
                )}
                <th className="px-4 py-2.5 text-right font-medium"><Tr text={"Recipes"} /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((i) => (
                <tr key={i.id} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/stock/items/${i.id}`}
                      className="font-medium text-stone-900 hover:text-brand-800 hover:underline"
                    >
                      {i.name}
                    </Link>
                    <span className="block text-xs text-stone-400">
                      <Tr text={ITEM_CATEGORY_LABELS[i.category]} />{" "}<Tr text={"· measured in {unit}"} vars={{ unit: i.unit }} /></span>
                  </td>
                  <td className="px-3 py-2.5 text-stone-600">
                    {i.costPack ? (
                      <>
                        {i.costPack.vendorName}
                        {i.vendorCount > 1 && (
                          <span className="ml-1 text-xs text-stone-400">
                            +{i.vendorCount - 1}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-stone-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-stone-600">
                    {i.costPack ? describePack(i.costPack) : ""}
                  </td>
                  {showCosts && (
                    <>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {i.costPack ? (
                          formatMoney(i.costPack.packPrice)
                        ) : i.costExempt ? (
                          <Badge><Tr text={"Not costed"} /></Badge>
                        ) : (
                          <Badge tone="amber"><Tr text={"No price"} /></Badge>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap text-stone-600 tabular-nums">
                        {i.costPack ? packUnitPrice(i.costPack) : ""}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-2.5 text-right text-stone-600 tabular-nums">
                    {i.usedInCount || <span className="text-stone-300">0</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
