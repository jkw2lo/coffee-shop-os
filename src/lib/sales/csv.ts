/**
 * CSV parsing and column detection for POS sales exports. Runs in the
 * browser (to preview a file before upload) and on the server.
 */

/** Parses CSV text into rows of cells. Handles quotes, escaped quotes and CRLF. */
export function parseCsv(text: string, delimiter = ","): string[][] {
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
    else if (ch === delimiter) {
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

/** Common headings, English POS exports first, then Chinese platforms (美团, 饿了么, 抖音…). */
const CANDIDATES: Record<keyof ColumnMap, string[]> = {
  date: ["date", "order date", "business date", "sale date", "transaction date", "day",
    "日期", "营业日期", "下单日期", "下单时间", "订单时间", "交易时间", "支付时间", "时间"],
  item: ["item", "item name", "menu item", "product", "product name", "name",
    "商品名称", "菜品名称", "商品名", "菜品", "商品", "品名", "产品名称", "名称"],
  variant: ["price point name", "variation", "size", "variant", "modifier", "option",
    "规格", "规格名称", "杯型", "口味", "属性", "sku"],
  quantity: ["qty", "quantity", "items sold", "count", "units", "sold",
    "数量", "销量", "销售数量", "商品数量", "份数", "件数"],
  netSales: ["net sales", "net amount", "net", "sales", "gross sales", "amount", "total",
    "实收金额", "商品实收", "实收", "实付金额", "销售额", "营业额", "金额", "小计", "合计"],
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

  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日?/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  // An Excel date that came through as a serial number (days since 1899-12-30).
  if (/^\d{5}(\.\d+)?$/.test(s) && +s >= 30000 && +s <= 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 86_400_000);
    return valid(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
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

/** Reads "$1,234.50", "¥28.00", "12元", "(3.00)" or "12" as a number, or null. */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/[¥￥$€£元]/g, "").replace(/，/g, ",").replace(/．/g, ".");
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

/**
 * Which row holds the column headings. Reports from delivery platforms often
 * start with a title and date range, so it's the first row about as wide as
 * the table.
 */
export function findHeaderRow(rows: string[][]): number {
  const width = (r: string[]) => r.filter((c) => c.trim() !== "").length;
  const sample = rows.slice(0, 30);
  const max = Math.max(0, ...sample.map(width));
  const idx = sample.findIndex((r) => width(r) >= Math.max(2, Math.ceil(max * 0.6)));
  return idx < 0 ? 0 : idx;
}

/** A saved layout names columns by heading, so it still works if columns move. */
export type SourceColumns = {
  date: string;
  item: string;
  variant: string | null;
  quantity: string;
  netSales: string | null;
};

/** The heading used to save a column: its text, or "#3" for a column with none. */
export function headingKey(headers: string[], i: number) {
  return headers[i]?.trim() || `#${i + 1}`;
}

function findHeading(headers: string[], key: string) {
  const i = headers.findIndex((h, j) => headingKey(headers, j) === key);
  return i < 0 ? undefined : i;
}

export function mapToColumns(headers: string[], map: ColumnMap): SourceColumns {
  const k = (i: number | null) => (i === null ? null : headingKey(headers, i));
  return { date: k(map.date)!, item: k(map.item)!, variant: k(map.variant), quantity: k(map.quantity)!, netSales: k(map.netSales) };
}

/** Applies a saved layout to a file's headings, or null if a needed column is missing. */
export function columnsToMap(headers: string[], cols: SourceColumns): ColumnMap | null {
  const date = findHeading(headers, cols.date);
  const item = findHeading(headers, cols.item);
  const quantity = findHeading(headers, cols.quantity);
  if (date === undefined || item === undefined || quantity === undefined) return null;
  const variant = cols.variant ? findHeading(headers, cols.variant) : undefined;
  const netSales = cols.netSales ? findHeading(headers, cols.netSales) : undefined;
  if ((cols.variant && variant === undefined) || (cols.netSales && netSales === undefined)) return null;
  return { date, item, quantity, variant: variant ?? null, netSales: netSales ?? null };
}

/** The saved channel whose layout fits these headings best, if any fits. */
export function matchSource<S extends { headers: string[]; columns: SourceColumns }>(headers: string[], sources: S[]): S | undefined {
  const have = new Set(headers.map((_, i) => headingKey(headers, i)));
  let best: { s: S; score: number } | undefined;
  for (const s of sources) {
    if (!columnsToMap(headers, s.columns)) continue;
    const score = s.headers.filter((h) => have.has(h)).length / Math.max(s.headers.length, have.size);
    if (!best || score > best.score) best = { s, score };
  }
  return best?.s;
}
