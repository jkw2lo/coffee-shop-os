import type { ShopFile, ShopFileRow } from "@/core/shop-file";

const DAY = 24 * 60 * 60 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Timestamps between 2001 and 2100, in milliseconds: anything else is a plain number. */
const isTimestamp = (v: unknown): v is number => typeof v === "number" && v > 1e12 && v < 4.1e12;

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from the file's export date to `today` (both YYYY-MM-DD). */
export function daysSince(exportedAt: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${exportedAt.slice(0, 10)}T00:00:00Z`)) / DAY);
}

/**
 * The same shop file with every date and timestamp moved forward by `days`,
 * so sample data made once still looks like the last few weeks.
 */
export function shiftShopFile(file: ShopFile, days: number): ShopFile {
  if (!days) return file;
  const row = (r: ShopFileRow): ShopFileRow =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [k, typeof v === "string" && DATE.test(v) ? shiftDate(v, days) : isTimestamp(v) ? v + days * DAY : v]),
    );
  return {
    ...file,
    exportedAt: new Date(Date.parse(file.exportedAt) + days * DAY).toISOString(),
    tables: Object.fromEntries(Object.entries(file.tables).map(([name, rows]) => [name, rows.map(row)])),
  };
}
