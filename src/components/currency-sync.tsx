"use client";

import { setCurrency } from "@/core/currency";

/** Tells money formatting in the browser which currency the shop uses. */
export function CurrencySync({ currency }: { currency: string }) {
  // Set during render so everything rendered after this already uses it.
  setCurrency(currency);
  return null;
}
