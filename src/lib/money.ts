const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdPrecise = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return usd.format(n);
}

/** Like formatMoney but keeps sub-cent precision, for unit costs. */
export function formatMoneyPrecise(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return Math.abs(n) >= 1 ? usd.format(n) : usdPrecise.format(n);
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
