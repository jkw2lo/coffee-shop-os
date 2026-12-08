/** Formats a quantity with at most two decimals and no trailing zeros. */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "";
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

const BIG_UNITS: Record<string, { unit: string; factor: number }> = {
  g: { unit: "kg", factor: 1000 },
  ml: { unit: "L", factor: 1000 },
};

/**
 * Scales a quantity and steps up to a larger unit when it reads better,
 * e.g. 2,500 g → 2.5 kg after doubling a batch.
 */
export function scaleQuantity(
  quantity: number,
  unit: string,
  factor = 1,
): { quantity: number; unit: string } {
  const scaled = quantity * factor;
  const big = BIG_UNITS[unit];
  if (big && scaled >= big.factor) {
    return { quantity: scaled / big.factor, unit: big.unit };
  }
  return { quantity: scaled, unit };
}

export function formatAmount(quantity: number, unit: string, factor = 1) {
  const s = scaleQuantity(quantity, unit, factor);
  return `${formatNumber(s.quantity)} ${s.unit}`.trim();
}

export function formatRelativeDate(date: Date, now: Date): string {
  const days = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
