"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, cn, EmptyState } from "@/components/ui";
import { formatCount, STATUS_LABEL, STATUS_TONE } from "@/lib/inventory/format";
import type { StockStatus } from "@/lib/inventory/levels";
import type { StockRow, StorageAreaRow } from "@/lib/inventory/types";

type Filter = "all" | "attention" | StockStatus;

function shortDate(ms: number | null) {
  if (!ms) return "Never";
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function StockTable({ rows, areas }: { rows: StockRow[]; areas: StorageAreaRow[] }) {
  const tracked = rows.filter((r) => r.tracked);
  const needs = tracked.filter((r) => r.status === "low" || r.status === "out");
  const [filter, setFilter] = useState<Filter>(needs.length ? "attention" : "all");
  const [area, setArea] = useState("all");

  const shown = useMemo(
    () =>
      tracked.filter((r) => {
        if (area !== "all" && (r.storageAreaId ?? "none") !== area) return false;
        if (filter === "all") return true;
        if (filter === "attention") return r.status === "low" || r.status === "out";
        return r.status === filter;
      }),
    [tracked, filter, area],
  );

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
              {c.label}
              <span className="ml-1.5 text-stone-400">{c.count}</span>
            </button>
          ))}
        </div>
        {areas.length > 0 && (
          <select
            aria-label="Storage area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="h-10 rounded-lg bg-white px-3 text-sm ring-1 ring-stone-300 md:ml-auto"
          >
            <option value="all">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
            <option value="none">No area</option>
          </select>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={filter === "attention" ? "Nothing below par" : "No items match"}
          description={filter === "attention" ? "Everything counted is at or above par." : undefined}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-4 py-2.5 font-medium">Item</th>
                <th className="px-3 py-2.5 text-right font-medium">On hand</th>
                <th className="px-3 py-2.5 text-right font-medium">Par</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Vendor</th>
                <th className="px-4 py-2.5 text-right font-medium">Counted</th>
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
                    <span className="block text-xs text-stone-400">{r.storageAreaName ?? "No area"}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">
                    {formatCount(r.onHandBase, r.countFactor, r.countUnit)}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap text-stone-600 tabular-nums">
                    {r.parLevel === null ? "—" : `${r.parLevel} ${r.countUnit}`}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-stone-600">{r.costPack?.vendorName ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap text-stone-500">
                    {shortDate(r.countedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-stone-500">
        On hand is estimated from the last count, plus deliveries received, minus waste
        logged and what imported sales used since.
      </p>
    </div>
  );
}
