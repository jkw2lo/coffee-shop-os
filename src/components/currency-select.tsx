"use client";

import { inputClass } from "@/components/ui";
import { useLocale } from "@/i18n/client";
import { CURRENCIES, currencySymbol } from "@/core/currency";

/** "¥ · Chinese Yuan (CNY)", named in the reader's language. */
export function CurrencySelect({ value, onChange, id }: { value: string; onChange: (c: string) => void; id?: string }) {
  const locale = useLocale();
  const names = new Intl.DisplayNames([locale], { type: "currency" });
  return (
    <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      {CURRENCIES.map((c) => (
        <option key={c} value={c}>
          {currencySymbol(c)} · {names.of(c)} ({c})
        </option>
      ))}
    </select>
  );
}
