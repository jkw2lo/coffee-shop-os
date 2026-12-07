/**
 * CSV parsing and column detection for POS sales exports. Runs in the
 * browser (to preview a file before upload) and on the server.
 */

/** Parses CSV text into rows of cells. Handles quotes, escaped quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, ""); // strip a byte-order mark

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export type ColumnMap = {
  date: number;
  item: number;
  variant: number | null;
  quantity: number;
  netSales: number | null;
};

const CANDIDATES: Record<keyof ColumnMap, string[]> = {
  date: ["date", "order date", "business date", "sale date", "transaction date", "day"],
  item: ["item", "item name", "menu item", "product", "product name", "name"],
  variant: ["price point name", "variation", "size", "variant", "modifier", "option"],
  quantity: ["qty", "quantity", "items sold", "count", "units", "sold"],
  netSales: ["net sales", "net amount", "net", "sales", "gross sales", "amount", "total"],
};

/** Guesses which columns hold what, from common POS export headers. */
export function guessColumns(headers: string[]): Partial<ColumnMap> {
  const norm = headers.map((h) => h.trim().toLowerCase());
  const used = new Set<number>();
  const out: Partial<ColumnMap> = {};
  for (const key of ["date", "variant", "quantity", "netSales", "item"] as (keyof ColumnMap)[]) {
    for (const cand of CANDIDATES[key]) {
      const idx = norm.findIndex((h, i) => !used.has(i) && h === cand);
      if (idx >= 0) {
        out[key] = idx;
        used.add(idx);
        break;
      }
    }
    if (out[key] === undefined) {
      const idx = norm.findIndex((h, i) => !used.has(i) && CANDIDATES[key].some((c) => h.includes(c)));
      if (idx >= 0) {
        out[key] = idx;
        used.add(idx);
      }
    }
  }
  return out;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads a date in common export formats as "YYYY-MM-DD", or null. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  const pad = (n: number) => String(n).padStart(2, "0");
  const valid = (y: number, m: number, d: number) =>
    m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${pad(m)}-${pad(d)}` : null;

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return valid(y, +m[1], +m[2]); // US order: month/day/year
  }
  m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/);
  if (m) {
    const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
    return month ? valid(+m[3], month, +m[2]) : null;
  }
  return null;
}

/** Reads "$1,234.50", "(3.00)" or "12" as a number, or null. */
export function parseNumber(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;
  const negative = /^\(.*\)$/.test(s) || s.startsWith("-");
  s = s.replace(/[()$,\s-]/g, "");
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const n = Number(s);
  return negative ? -n : n;
}

export type SaleRow = {
  date: string;
  item: string;
  variant: string;
  quantity: number;
  netSales: number;
};

/**
 * Turns parsed CSV rows into sales, summed per day, item and variant.
 * Rows without a readable date, item or quantity are counted as skipped.
 */
export function extractSales(
  rows: string[][],
  map: ColumnMap,
): { sales: SaleRow[]; skipped: number } {
  const totals = new Map<string, SaleRow>();
  let skipped = 0;
  for (const r of rows) {
    const date = parseDate(r[map.date] ?? "");
    const item = (r[map.item] ?? "").trim();
    const quantity = parseNumber(r[map.quantity] ?? "");
    if (!date || !item || quantity === null) {
      skipped++;
      continue;
    }
    const variant = map.variant === null ? "" : (r[map.variant] ?? "").trim();
    const net = map.netSales === null ? 0 : (parseNumber(r[map.netSales] ?? "") ?? 0);
    const key = `${date}|${item.toLowerCase()}|${variant.toLowerCase()}`;
    const prev = totals.get(key);
    if (prev) {
      prev.quantity += quantity;
      prev.netSales += net;
    } else totals.set(key, { date, item, variant, quantity, netSales: net });
  }
  return { sales: [...totals.values()], skipped };
}

/** The key POS items are matched on: case and spacing don't matter. */
export function posKey(item: string, variant: string) {
  const n = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return `${n(item)} | ${n(variant)}`;
}
