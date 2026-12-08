import { formatNumber } from "@/core/recipes/format";
import type { StockStatus } from "./levels";

/** "3.5 cases" style quantity in the item's count unit. */
export function formatCount(baseQty: number | null, countFactor: number, countUnit: string) {
  if (baseQty === null) return "—";
  return `${formatNumber(baseQty / countFactor)} ${countUnit}`;
}

export const STATUS_LABEL: Record<StockStatus, string> = {
  out: "Out",
  low: "Below par",
  ok: "OK",
  uncounted: "Not counted",
  no_par: "No par set",
};

export const STATUS_TONE = {
  out: "red",
  low: "amber",
  ok: "green",
  uncounted: "neutral",
  no_par: "neutral",
} as const;
