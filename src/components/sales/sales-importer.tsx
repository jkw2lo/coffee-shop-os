"use client";

import { useLocale } from "@/i18n/client";
import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { FileUp } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Button, Card, cn, Field, inputClass } from "@/components/ui";
import { importSales } from "@/lib/sales/actions";
import { extractSales, guessColumns, parseCsv, type ColumnMap } from "@/lib/sales/csv";
import { formatMoney } from "@/lib/money";
import { formatShopDate } from "@/lib/playbook/time";

type Parsed = { filename: string; headers: string[]; rows: string[][] };

const FIELDS: { key: keyof ColumnMap; label: string; optional?: boolean }[] = [
  { key: "date", label: "Date" },
  { key: "item", label: "Item name" },
  { key: "variant", label: "Size / variation", optional: true },
  { key: "quantity", label: "Quantity sold" },
  { key: "netSales", label: "Net sales ($)", optional: true },
];

export function SalesImporter() {
  const locale = useLocale();
  const t = useT();
  const [file, setFile] = useState<Parsed | null>(null);
  const [map, setMap] = useState<Partial<ColumnMap>>({});
  const [replace, setReplace] = useState(true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(f: File) {
    setMessage(null);
    const rows = parseCsv(await f.text());
    if (rows.length < 2) {
      setMessage({ ok: false, text: "That file has no rows to import." });
      return;
    }
    const [headers, ...body] = rows;
    setFile({ filename: f.name, headers, rows: body });
    setMap(guessColumns(headers));
  }

  const ready = file && map.date !== undefined && map.item !== undefined && map.quantity !== undefined;
  const result = useMemo(() => {
    if (!ready) return null;
    return extractSales(file.rows, {
      date: map.date!,
      item: map.item!,
      variant: map.variant ?? null,
      quantity: map.quantity!,
      netSales: map.netSales ?? null,
    });
  }, [file, map, ready]);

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

  function submit() {
    if (!file || !result) return;
    startTransition(async () => {
      const res = await importSales({ filename: file.filename, sales: result.sales, replaceOverlap: replace });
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
      <p className="mb-4 text-sm text-stone-500"><Tr text={"Export an item sales report as CSV from your POS (one row per item per day, or per sale) and drop it here."} /></p>
      {!file ? (
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-stone-300 px-6 py-8 text-center hover:border-brand-400 hover:bg-brand-50/40">
          <FileUp className="size-8 text-stone-400" />
          <span className="font-medium text-stone-700"><Tr text={"Choose a CSV file"} /></span>
          <span className="text-xs text-stone-500"><Tr text={"Item sales export from Square, Toast, Clover or similar"} /></span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
        </label>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-stone-700">
            <strong>{file.filename}</strong>{" "}<Tr text={"· {length} rows."} vars={{ length: file.rows.length }} />{" "}
            <button type="button" onClick={() => setFile(null)} className="text-brand-700 hover:underline"><Tr text={"Choose another"} /></button>
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {FIELDS.map((f) => (
              <Field key={f.key} label={t(f.label)}>
                <select
                  className={inputClass}
                  value={map[f.key] ?? ""}
                  onChange={(e) =>
                    setMap({ ...map, [f.key]: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                >
                  <option value="">{f.optional ? t("None") : t("Choose column…")}</option>
                  {file.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Column ${i + 1}`}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
          </div>
          {result && (
            <>
              {summary ? (
                <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700 ring-1 ring-stone-200">
                  {formatShopDate(summary.from, { year: true, locale })}{" "}<Tr text={"to"} />{" "}{formatShopDate(summary.to, { year: true, locale })} ·{" "}<Tr text={"{items} menu items · {units} sold"} vars={{ items: summary.items, units: Math.round(summary.units) }} />{map.netSales !== undefined && ` · ${formatMoney(summary.net)} net sales`}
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
                          <td className="px-3 py-1.5">{s.date}</td>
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
            <span><Tr text={"Replace sales already imported for these dates"} /><span className="block text-xs text-stone-500"><Tr text={"Keeps a re-uploaded week from being counted twice."} /></span>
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
