"use client";

import { ArrowDown, ArrowUp, Download, Search } from "lucide-react";
import { useState } from "react";
import { cn, inputClass } from "@/components/ui";
import { useLocale, useT } from "@/i18n/client";
import { intlLocale } from "@/i18n/translate";
import type { Cell, ColumnType } from "@/lib/data/datasets";

type Col = { key: string; header: string; type?: ColumnType };
const PAGE = 100;

export function DataTable({
  columns,
  rows,
  csvHref,
  timeZone,
}: {
  columns: Col[];
  rows: Record<string, Cell>[];
  csvHref: string;
  timeZone: string;
}) {
  const t = useT();
  const locale = intlLocale(useLocale());
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const fmt = (v: Cell, type?: ColumnType) => {
    if (v === null || v === undefined || v === "") return "";
    switch (type) {
      case "bool":
        return v ? t("yes") : t("no");
      case "money":
        return typeof v === "number" ? v.toLocaleString(locale, { style: "currency", currency: "USD" }) : String(v);
      case "percent":
        return typeof v === "number" ? `${(v * 100).toFixed(1)}%` : String(v);
      case "number":
        return typeof v === "number" ? v.toLocaleString(locale, { maximumFractionDigits: 3 }) : String(v);
      case "datetime":
        return typeof v === "number"
          ? new Date(v).toLocaleString(locale, { timeZone, dateStyle: "medium", timeStyle: "short" })
          : String(v);
      default:
        return String(v);
    }
  };

  const filtered = (() => {
    const needle = q.trim().toLowerCase();
    let list = needle
      ? rows.filter((r) => columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(needle)))
      : rows;
    if (sort) {
      list = [...list].sort((a, b) => {
        const x = a[sort.key];
        const y = b[sort.key];
        if (x === y) return 0;
        if (x === null || x === undefined || x === "") return 1;
        if (y === null || y === undefined || y === "") return -1;
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), locale)) * sort.dir;
      });
    }
    return list;
  })();

  const numeric = (type?: ColumnType) => type === "number" || type === "money" || type === "percent";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
          <input
            className={cn(inputClass, "pl-9")}
            placeholder={t("Search")}
            aria-label={t("Search")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
          />
        </label>
        <p className="text-sm text-stone-500">{t("{n} rows", { n: filtered.length })}</p>
        <a
          href={csvHref}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-800 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-900"
        >
          <Download className="size-4" /> {t("Download CSV")}
        </a>
      </div>
      <div className="relative overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-stone-50 text-left text-xs text-stone-500">
            <tr>
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} className={cn("px-3 py-2 font-medium whitespace-nowrap", numeric(c.type) && "text-right")}>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-stone-900"
                      onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 }))}
                    >
                      {c.header}
                      {active && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.slice(0, limit).map((r, i) => (
              <tr key={i} className="hover:bg-stone-50">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      "max-w-xs truncate px-3 py-1.5 text-stone-800",
                      numeric(c.type) && "text-right tabular-nums",
                      c.type === "bool" && r[c.key] === false && "text-stone-400",
                    )}
                    title={String(r[c.key] ?? "")}
                  >
                    {fmt(r[c.key], c.type)}
                  </td>
                ))}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-stone-500">
                  {t("No rows")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > limit && (
        <button
          type="button"
          className="mt-3 w-full rounded-lg py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
          onClick={() => setLimit((l) => l + PAGE * 5)}
        >
          {t("Show more ({n} left)", { n: filtered.length - limit })}
        </button>
      )}
    </div>
  );
}
