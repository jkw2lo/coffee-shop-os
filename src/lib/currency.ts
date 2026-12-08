/**
 * The shop's currency. Prices are stored as plain numbers; this only decides
 * how they're shown. Kept on globalThis so every part of the app (server
 * components, client components, background code) sees the same value.
 */
export const CURRENCIES = ["USD", "CNY", "HKD", "TWD", "JPY", "KRW", "SGD", "AUD", "NZD", "CAD", "GBP", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

const g = globalThis as { __shopCurrency?: Currency };

export function isCurrency(c: unknown): c is Currency {
  return typeof c === "string" && (CURRENCIES as readonly string[]).includes(c);
}

const DEFAULT_CURRENCY: Currency = "USD";

export function getCurrency(): Currency {
  return g.__shopCurrency || DEFAULT_CURRENCY;
}

export function setCurrency(c: string) {
  if (isCurrency(c)) g.__shopCurrency = c;
}

/** A sensible currency for a new shop, from its timezone. */
export function currencyForTimezone(zone: string): Currency {
  const byZone: Record<string, Currency> = {
    "Asia/Shanghai": "CNY",
    "Asia/Chongqing": "CNY",
    "Asia/Harbin": "CNY",
    "Asia/Urumqi": "CNY",
    "Asia/Hong_Kong": "HKD",
    "Asia/Macau": "HKD",
    "Asia/Taipei": "TWD",
    "Asia/Tokyo": "JPY",
    "Asia/Seoul": "KRW",
    "Asia/Singapore": "SGD",
    "Europe/London": "GBP",
    "Pacific/Auckland": "NZD",
  };
  if (byZone[zone]) return byZone[zone];
  if (zone.startsWith("Australia/")) return "AUD";
  if (["America/Toronto", "America/Vancouver", "America/Edmonton", "America/Winnipeg", "America/Halifax", "America/St_Johns", "America/Regina"].includes(zone)) return "CAD";
  if (zone.startsWith("Europe/")) return "EUR";
  return "USD";
}

/** "¥", "$", "€"… */
export function currencySymbol(c: Currency = getCurrency()): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: c, currencyDisplay: "narrowSymbol" })
    .formatToParts(0)
    .find((p) => p.type === "currency")!.value;
}
