"use client";

import { useLocale } from "@/i18n/client";
import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { CheckCircle2, FileUp, Pencil, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { deleteSalesSource, importSales } from "@/lib/sales/actions";
import {
  columnsToMap,
  extractSales,
  findHeaderRow,
  guessColumns,
  headingKey,
  mapToColumns,
  matchSource,
  type ColumnMap,
} from "@/core/sales/csv";
import { readSalesFile, SalesFileError } from "@/core/sales/read-file";
import type { SalesSource } from "@/lib/sales/queries";
import { formatMoney } from "@/core/money";
import { formatShopDate } from "@/core/playbook/time";

type Loaded = { filename: string; raw: string[][] };

const FIELDS: { key: keyof ColumnMap; label: string; help: string; optional?: boolean }[] = [
  { key: "date", label: "Date", help: "When it sold. A date-and-time column works too." },
  { key: "item", label: "Item name", help: "The drink or food name, e.g. Latte." },
  { key: "quantity", label: "Quantity sold", help: "How many were sold on that row." },
  { key: "variant", label: "Size / variation", help: "Size, temperature or options, if the file has them.", optional: true },
  { key: "netSales", label: "Amount", help: "What the shop received for that row, after discounts.", optional: true },
];

/**
 * Channel names to tap instead of typing, led by the ones common where the
 * reader's language is spoken. Any name can be typed; the app is the same everywhere.
 */
const CHANNEL_IDEAS: Record<string, string[]> = {
  en: ["Square", "Toast", "Clover", "DoorDash", "Uber Eats", "Grubhub", "In-store POS"],
  "zh-CN": ["Meituan", "Eleme", "Douyin", "WeChat mini program", "Dianping", "In-store POS"],
};

export function SalesImporter({ sources }: { sources: SalesSource[] }) {
  const locale = useLocale();
  const t = useT();
  const [file, setFile] = useState<Loaded | null>(null);
  const [headerRow, setHeaderRow] = useState(0);
  const [map, setMap] = useState<Partial<ColumnMap>>({});
  const [matched, setMatched] = useState<SalesSource | null>(null);
  const [editing, setEditing] = useState(false);
  const [channel, setChannel] = useState("");
  const [remember, setRemember] = useState(true);
  const [replace, setReplace] = useState(true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const headers = useMemo(() => file?.raw[headerRow] ?? [], [file, headerRow]);
  const rows = useMemo(() => file?.raw.slice(headerRow + 1) ?? [], [file, headerRow]);

  /** Picks headings and columns for a file: a saved channel's layout if one fits, else a guess. */
  function setUp(raw: string[][], row: number) {
    const hs = raw[row] ?? [];
    let source = matchSource(hs, sources);
    let at = row;
    if (!source) {
      // A saved layout may have its headings on a different row than the guess.
      for (const s of sources) {
        if (raw[s.headerRow] && columnsToMap(raw[s.headerRow], s.columns)) {
          source = s;
          at = s.headerRow;
          break;
        }
      }
    }
    setHeaderRow(at);
    if (source) {
      setMap(columnsToMap(raw[at], source.columns) ?? {});
      setMatched(source);
      setChannel(source.name);
      setEditing(false);
    } else {
      setMap(guessColumns(hs));
      setMatched(null);
      setChannel("");
      setEditing(true);
    }
  }

  async function onFile(f: File) {
    setMessage(null);
    try {
      const raw = await readSalesFile(f);
      if (raw.length < 2) {
        setMessage({ ok: false, text: "That file has no rows to import." });
        return;
      }
      setFile({ filename: f.name, raw });
      setRemember(true);
      setUp(raw, findHeaderRow(raw));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof SalesFileError ? e.message : "That file couldn't be read. Try saving it as CSV." });
    }
  }

  const ready = file && map.date !== undefined && map.item !== undefined && map.quantity !== undefined;
  const result = useMemo(() => {
    if (!ready) return null;
    return extractSales(rows, {
      date: map.date!,
      item: map.item!,
      variant: map.variant ?? null,
      quantity: map.quantity!,
      netSales: map.netSales ?? null,
    });
  }, [rows, map, ready]);

  const summary = useMemo(() => {
    if (!result || !result.sales.length) return null;
    const dates = result.sales.map((s) => s.date).sort();
    return {
      from: dates[0],
      to: dates.at(-1)!,
      units: result.sales.reduce((s, r) => s + r.quantity, 0),
      net: result.sales.reduce((s, r) => s + r.netSales, 0),
      items: new Set(result.sales.map((s) => `${s.item}|${s.variant}`.toLowerCase())).size,
    };
  }, [result]);

  /** A few example values from a column, so it's clear which one is which. */
  const samples = (col: number | undefined) => {
    if (col === undefined) return [];
    const seen = new Set<string>();
    for (const r of rows) {
      const v = (r[col] ?? "").trim();
      if (v) seen.add(v.length > 24 ? `${v.slice(0, 24)}…` : v);
      if (seen.size >= 3) break;
    }
    return [...seen];
  };

  const changed = matched && ready && JSON.stringify(columnsToMap(headers, matched.columns)) !== JSON.stringify({ date: map.date, item: map.item, quantity: map.quantity, variant: map.variant ?? null, netSales: map.netSales ?? null });
  const name = channel.trim();

  function submit() {
    if (!file || !result || !ready) return;
    if (!name) {
      setMessage({ ok: false, text: "Name the sales channel, e.g. DoorDash" });
      return;
    }
    const full: ColumnMap = { date: map.date!, item: map.item!, quantity: map.quantity!, variant: map.variant ?? null, netSales: map.netSales ?? null };
    startTransition(async () => {
      const res = await importSales({
        filename: file.filename,
        sales: result.sales,
        replaceOverlap: replace,
        source: {
          id: matched && matched.name === name ? matched.id : null,
          name,
          remember: matched && matched.name === name ? !!changed || remember : remember,
          headers: headers.map((_, i) => headingKey(headers, i)),
          headerRow,
          columns: mapToColumns(headers, full),
        },
      });
      if (res.ok) {
        setMessage({
          ok: true,
          text: [t("Imported {n} lines.", { n: result.sales.length }), res.data.newItems ? t(res.data.newItems === 1 ? "{n} new menu item to check below." : "{n} new menu items to check below.", { n: res.data.newItems }) : ""].filter(Boolean).join(" "),
        });
        setFile(null);
      } else setMessage({ ok: false, text: res.error });
    });
  }

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Import sales"} />{" "}<InfoTip id="plan.sales" /></h2>
      <p className="mb-4 text-sm text-stone-500"><Tr text={"Export an item sales report from each channel you sell on (delivery apps, mini program, POS) as Excel or CSV, and add it here. Each channel's layout is remembered."} /></p>
      {!file ? (
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-stone-300 px-6 py-8 text-center hover:border-brand-400 hover:bg-brand-50/40">
            <FileUp className="size-8 text-stone-400" />
            <span className="font-medium text-stone-700"><Tr text={"Choose a sales file"} /></span>
            <span className="text-xs text-stone-500"><Tr text={"Excel (.xlsx) or CSV, from your POS or delivery apps (Square, Toast, DoorDash…)"} /></span>
            <input
              type="file"
              accept=".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onFile(f);
              }}
            />
          </label>
          {sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-xs text-stone-500"><Tr text={"Saved channels:"} /></span>
              {sources.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-stone-100 py-0.5 pr-1 pl-2.5 text-stone-700 ring-1 ring-stone-200">
                  {s.name}
                  <button
                    type="button"
                    aria-label={t("Forget {name}", { name: s.name })}
                    disabled={pending}
                    onClick={() => confirm(t("Forget the saved columns for {name}? Its past imports stay.", { name: s.name })) && startTransition(async () => void (await deleteSalesSource(s.id)))}
                    className="rounded-full p-0.5 text-stone-400 hover:bg-white hover:text-stone-600"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            <strong className="break-all">{file.filename}</strong>{" "}<Tr text={"· {length} rows."} vars={{ length: rows.length }} />{" "}
            <button type="button" onClick={() => setFile(null)} className="text-brand-700 hover:underline"><Tr text={"Choose another"} /></button>
          </p>

          {matched && !editing ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1"><Tr text={"Recognised as {name}. Using its saved columns."} vars={{ name: matched.name }} /></span>
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil className="size-3.5" /> <Tr text={"Check columns"} />
              </Button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200">
              <div>
                <p className="font-medium text-stone-900">{matched ? <Tr text={"Check the columns"} /> : <Tr text={"New layout: which column is which?"} />}</p>
                <p className="text-sm text-stone-600"><Tr text={"Pick the column for each one. The examples under it come from your file. It's remembered for next time."} /></p>
              </div>
              <label className="flex flex-wrap items-center gap-2 text-sm text-stone-700">
                <Tr text={"Column names are on row"} />
                <select
                  className={cn(inputClass, "w-auto! py-1")}
                  value={headerRow}
                  onChange={(e) => {
                    const r = Number(e.target.value);
                    setHeaderRow(r);
                    setMap(guessColumns(file.raw[r] ?? []));
                  }}
                >
                  {file.raw.slice(0, 15).map((r, i) => (
                    <option key={i} value={i}>
                      {i + 1}: {r.filter((c) => c.trim()).slice(0, 3).join(" · ").slice(0, 40)}
                    </option>
                  ))}
                </select>
              </label>
              <ul className="divide-y divide-stone-200 rounded-lg bg-white ring-1 ring-stone-200">
                {FIELDS.map((f) => {
                  const col = map[f.key] ?? undefined;
                  const ex = samples(col === null ? undefined : col);
                  return (
                    <li key={f.key} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] sm:items-center">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-medium text-stone-900">
                          {t(f.label)}
                          {f.optional ? <Badge><Tr text={"Optional"} /></Badge> : col === undefined && <Badge tone="amber"><Tr text={"Needed"} /></Badge>}
                        </p>
                        <p className="text-xs text-stone-500">{t(f.help)}</p>
                      </div>
                      <div className="min-w-0">
                        <select
                          aria-label={t(f.label)}
                          className={cn(inputClass, col === undefined && !f.optional && "ring-amber-300")}
                          value={col ?? ""}
                          onChange={(e) => setMap({ ...map, [f.key]: e.target.value === "" ? undefined : Number(e.target.value) })}
                        >
                          <option value="">{f.optional ? t("Not in this file") : t("Choose column…")}</option>
                          {headers.map((h, i) => (
                            <option key={i} value={i}>
                              {h.trim() || t("Column {n}", { n: i + 1 })}
                            </option>
                          ))}
                        </select>
                        {ex.length > 0 && (
                          <p className="mt-1 truncate text-xs text-stone-500">
                            <Tr text={"e.g."} /> {ex.join(" · ")}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-stone-700" htmlFor="sales-channel">
              <Tr text={"Sales channel"} />
            </label>
            <input
              id="sales-channel"
              className={cn(inputClass, "sm:max-w-xs")}
              value={channel}
              maxLength={60}
              placeholder={t("e.g. DoorDash")}
              onChange={(e) => setChannel(e.target.value)}
            />
            {!matched && (
              <div className="flex flex-wrap gap-1.5">
                {(CHANNEL_IDEAS[locale] ?? CHANNEL_IDEAS.en).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(t(c))}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs ring-1 touch:py-1.5",
                      channel === t(c) ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-50",
                    )}
                  >
                    {t(c)}
                  </button>
                ))}
              </div>
            )}
            {(!matched || changed || matched.name !== name) && (
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-brand-700" />
                <Tr text={"Remember these columns for next time"} />
              </label>
            )}
          </div>

          {result && (
            <>
              {summary ? (
                <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700 ring-1 ring-stone-200">
                  {formatShopDate(summary.from, { year: true, locale })}{" "}<Tr text={"to"} />{" "}{formatShopDate(summary.to, { year: true, locale })} ·{" "}<Tr text={"{items} menu items · {units} sold"} vars={{ items: summary.items, units: Math.round(summary.units) }} />{map.netSales != null && ` · ${formatMoney(summary.net)}`}
                  {result.skipped > 0 && (
                    <span className="text-amber-700">{" "}<Tr text={"· {skipped} rows skipped (no date, item or quantity)"} vars={{ skipped: result.skipped }} /></span>
                  )}
                </p>
              ) : (
                <p className="text-sm text-red-700"><Tr text={"No rows could be read with these columns."} /></p>
              )}
              {result.sales.length > 0 && (
                <div className="overflow-x-auto rounded-lg ring-1 ring-stone-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-stone-50 text-left text-xs text-stone-500">
                        <th className="px-3 py-1.5 font-medium"><Tr text={"Date"} /></th>
                        <th className="px-3 py-1.5 font-medium"><Tr text={"Item"} /></th>
                        <th className="px-3 py-1.5 font-medium"><Tr text={"Size"} /></th>
                        <th className="px-3 py-1.5 text-right font-medium"><Tr text={"Qty"} /></th>
                        <th className="px-3 py-1.5 text-right font-medium"><Tr text={"Net"} /></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {result.sales.slice(0, 5).map((s, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5 whitespace-nowrap">{s.date}</td>
                          <td className="px-3 py-1.5">{s.item}</td>
                          <td className="px-3 py-1.5 text-stone-500">{s.variant || "—"}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{s.quantity}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{formatMoney(s.netSales)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          <label className="flex items-start gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={replace}
              onChange={(e) => setReplace(e.target.checked)}
              className="mt-0.5 size-4 accent-brand-700"
            />
            <span>{name ? <Tr text={"Replace {name} sales already imported for these dates"} vars={{ name }} /> : <Tr text={"Replace this channel's sales already imported for these dates"} />}<span className="block text-xs text-stone-500"><Tr text={"Keeps a re-uploaded week from being counted twice. Other channels aren't touched."} /></span>
            </span>
          </label>
          <Button variant="primary" onClick={submit} disabled={pending || !result?.sales.length}>
            {pending ? <Tr text={"Importing…"} /> : <Tr text={"Import"} />}
          </Button>
        </div>
      )}
      {message && (
        <p className={cn("mt-3 rounded-lg px-3 py-2 text-sm", message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          <Tr text={message.text} />
        </p>
      )}
    </Card>
  );
}
