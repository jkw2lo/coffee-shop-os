"use client";

import { useLocale } from "@/i18n/client";
import { intlLocale } from "@/i18n/translate";
import { formatShopDate } from "@/core/playbook/time";

/** A date or time in the reader's language, e.g. "Dec 7" or "12月7日". */
export function LocalDate({
  value,
  kind = "date",
  options,
}: {
  value: number | Date | string;
  kind?: "date" | "time" | "datetime";
  options?: Intl.DateTimeFormatOptions;
}) {
  const locale = intlLocale(useLocale());
  const d = new Date(value);
  if (kind === "time") return d.toLocaleTimeString(locale, options ?? { hour: "numeric", minute: "2-digit" });
  if (kind === "datetime") return d.toLocaleString(locale, options ?? { dateStyle: "medium", timeStyle: "short" });
  return d.toLocaleDateString(locale, options ?? { month: "short", day: "numeric" });
}

/** A shop-local "YYYY-MM-DD" date, e.g. "Sun, Dec 6" or "12月6日周日". */
export function ShopDate({ date, year = false }: { date: string; year?: boolean }) {
  return formatShopDate(date, { year, locale: useLocale() });
}
