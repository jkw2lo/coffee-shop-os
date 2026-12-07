/**
 * Stock levels without a POS connection: the last count, plus deliveries
 * received since, minus waste logged since. All quantities are in the item's
 * base unit (g, ml, each).
 */

export type Movement = { baseQty: number; at: number };

export type OnHand = {
  /** Estimated quantity now, or null if the item has never been counted. */
  baseQty: number | null;
  countedAt: number | null;
  receivedSince: number;
  wastedSince: number;
};

export function estimateOnHand(input: {
  lastCount: Movement | null;
  receipts: Movement[];
  waste: Movement[];
}): OnHand {
  const since = input.lastCount?.at ?? null;
  const after = (m: Movement) => since === null || m.at > since;
  const receivedSince = input.receipts.filter(after).reduce((s, m) => s + m.baseQty, 0);
  const wastedSince = input.waste.filter(after).reduce((s, m) => s + m.baseQty, 0);
  return {
    baseQty: input.lastCount
      ? Math.max(0, input.lastCount.baseQty + receivedSince - wastedSince)
      : null,
    countedAt: since,
    receivedSince,
    wastedSince,
  };
}

export type StockStatus = "out" | "low" | "ok" | "uncounted" | "no_par";

export function stockStatus(onHandBase: number | null, parBase: number | null): StockStatus {
  if (onHandBase === null) return "uncounted";
  if (onHandBase <= 0) return "out";
  if (parBase === null) return "no_par";
  return onHandBase < parBase ? "low" : "ok";
}

/**
 * Packs to order to bring stock back up to par. An uncounted item is treated
 * as empty, so the suggestion errs on the side of having enough.
 */
export function suggestPacks(input: {
  parBase: number | null;
  onHandBase: number | null;
  packBaseQty: number;
}): number {
  if (input.parBase === null || input.packBaseQty <= 0) return 0;
  const need = input.parBase - (input.onHandBase ?? 0);
  if (need <= 1e-9) return 0;
  // Tolerate float noise so 2.0000001 packs doesn't round up to 3.
  return Math.ceil(need / input.packBaseQty - 1e-6);
}
