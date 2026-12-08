import { getCurrency, type Currency } from "./currency";

const formatters = new Map<string, Intl.NumberFormat>();
function formatter(c: Currency, precise: boolean) {
  const key = `${c}:${precise}`;
  let f = formatters.get(key);
  if (!f) {
    const digits = new Intl.NumberFormat("en-US", { style: "currency", currency: c }).resolvedOptions().maximumFractionDigits ?? 2;
    f = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: c,
      currencyDisplay: "narrowSymbol",
      ...(precise ? { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 4) } : {}),
    });
    formatters.set(key, f);
  }
  return f;
}

/** A price in the shop's currency: "$4.75", "¥28.00". */
export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return formatter(getCurrency(), false).format(n);
}

/** Like formatMoney but keeps sub-cent precision, for unit costs. */
export function formatMoneyPrecise(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return formatter(getCurrency(), Math.abs(n) < 1).format(n);
}

export function formatPercent(fraction: number | null | undefined, digits = 0): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return "—";
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** "Case of 12 × 32 fl oz", "5 lb", "1 gal". */
export function describePack(p: {
  packCount: number;
  innerSize: number;
  innerUnit: string;
}): string {
  const size = `${trim(p.innerSize)} ${p.innerUnit}`;
  return p.packCount === 1 ? size : `${trim(p.packCount)} × ${size}`;
}

/** The pack price per inner unit, in the unit the vendor sells it in: "$4.25 / gal". */
export function packUnitPrice(p: {
  packCount: number;
  innerSize: number;
  innerUnit: string;
  packPrice: number;
}): string {
  const total = p.packCount * p.innerSize;
  if (total <= 0) return "—";
  return `${formatMoneyPrecise(p.packPrice / total)} / ${p.innerUnit}`;
}

function trim(n: number) {
  return Math.round(n * 1000) / 1000;
}
