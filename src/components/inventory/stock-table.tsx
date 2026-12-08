"use client";

import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import Link from "next/link";
import { useState } from "react";
import { Badge, cn, EmptyState } from "@/components/ui";
import { formatCount, STATUS_LABEL, STATUS_TONE } from "@/core/inventory/format";
import type { StockStatus } from "@/core/inventory/levels";
import type { StockRow, StorageAreaRow } from "@/core/inventory/types";

type Filter = "all" | "attention" | StockStatus;

export function StockTable({ rows, areas }: { rows: StockRow[]; areas: StorageAreaRow[] }) {
  const t = useT();
  const tracked = rows.filter((r) => r.tracked);
  const needs = tracked.filter((r) => r.status === "low" || r.status === "out");
  const [filter, setFilter] = useState<Filter>(needs.length ? "attention" : "all");
  const [area, setArea] = useState("all");

  const shown = tracked.filter((r) => {
    if (area !== "all" && (r.storageAreaId ?? "none") !== area) return false;
    if (filter === "all") return true;
    if (filter === "attention") return r.status === "low" || r.status === "out";
    return r.status === filter;
  });

  const chips: { key: Filter; label: string; count: number }[] = [
    { key: "attention", label: "Needs ordering", count: needs.length },
    { key: "uncounted", label: "Not counted", count: tracked.filter((r) => r.status === "uncounted").length },
    { key: "no_par", label: "No par", count: tracked.filter((r) => r.status === "no_par").length },
    { key: "all", label: "All tracked", count: tracked.length },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-stone-200/60 p-1">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={filter === c.key}
              onClick={() => setFilter(c.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                filter === c.key ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900",
              )}
            >
              {t(c.label)}
              <span className="ml-1.5 text-stone-400">{c.count}</span>
            </button>
          ))}
        </div>
        {areas.length > 0 && (
          <select
            aria-label={t("Storage area")}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="h-10 rounded-lg bg-white px-3 text-sm ring-1 ring-stone-300 md:ml-auto"
          >
            <option value="all">{t("All areas")}</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
            <option value="none">{t("No area")}</option>
          </select>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={filter === "attention" ? t("Nothing below par") : t("No items match")}
          description={filter === "attention" ? t("Everything counted is at or above par.") : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-4 py-2.5 font-medium"><Tr text={"Item"} /></th>
                <th className="px-3 py-2.5 text-right font-medium"><Tr text={"On hand"} /></th>
                <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell"><Tr text={"Par"} /></th>
                <th className="hidden px-3 py-2.5 font-medium sm:table-cell"><Tr text={"Status"} /></th>
                <th className="hidden px-3 py-2.5 font-medium lg:table-cell"><Tr text={"Vendor"} /></th>
                <th className="hidden px-4 py-2.5 text-right font-medium lg:table-cell"><Tr text={"Counted"} /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shown.map((r) => (
                <tr key={r.itemId} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/stock/items/${r.itemId}`}
                      className="font-medium text-stone-900 hover:text-brand-800 hover:underline"
                    >
                      {r.name}
                    </Link>
                    <span className="block text-xs text-stone-400">
                      {r.storageAreaName ?? <Tr text={"No area"} />}
                      {/* The vendor column only fits on wide screens. */}
                      {r.costPack?.vendorName && <span className="lg:hidden"> · {r.costPack.vendorName}</span>}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                    <span className="font-medium">{formatCount(r.onHandBase, r.countFactor, r.countUnit)}</span>
                    {/* On phones par and status sit under the amount. */}
                    <span className="block text-xs text-stone-500 sm:hidden">
                      {r.parLevel !== null && `${t("Par {n}", { n: r.parLevel })} · `}
                      <span className={r.status === "out" ? "font-medium text-red-700" : r.status === "low" ? "font-medium text-amber-700" : ""}>
                        <Tr text={STATUS_LABEL[r.status]} />
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-3 py-2.5 text-right whitespace-nowrap text-stone-600 tabular-nums sm:table-cell">
                    {r.parLevel === null ? "—" : `${r.parLevel} ${r.countUnit}`}
                  </td>
                  <td className="hidden px-3 py-2.5 whitespace-nowrap sm:table-cell">
                    <Badge tone={STATUS_TONE[r.status]}><Tr text={STATUS_LABEL[r.status]} /></Badge>
                  </td>
                  <td className="hidden px-3 py-2.5 text-stone-600 lg:table-cell">{r.costPack?.vendorName ?? "—"}</td>
                  <td className="hidden px-4 py-2.5 text-right whitespace-nowrap text-stone-500 lg:table-cell">
                    {r.countedAt ? <LocalDate value={r.countedAt} /> : <Tr text={"Never"} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-stone-500"><Tr text={"On hand is estimated from the last count, plus deliveries received, minus waste logged and what imported sales used since."} /></p>
    </div>
  );
}
