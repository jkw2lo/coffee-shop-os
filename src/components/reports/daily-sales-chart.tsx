"use client";

import { ShopDate } from "@/components/local-date";
import { useT, useLocale } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { useState } from "react";
import { cn } from "@/components/ui";
import { formatMoney } from "@/core/money";
import { formatShopDate } from "@/core/playbook/time";

type Day = { date: string; netSales: number; units: number };

/** Net sales per day: one series, so one hue and no legend; hover for the numbers. */
export function DailySalesChart({ days }: { days: Day[] }) {
  const t = useT();
  const locale = useLocale();
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(...days.map((d) => d.netSales), 1);
  const showEvery = days.length > 16 ? 7 : days.length > 8 ? 2 : 1;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-stone-900"><Tr text={"Net sales by day"} /></h3>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          className="text-xs font-medium text-brand-700 hover:underline"
        >
          {asTable ? <Tr text={"Show chart"} /> : <Tr text={"Show table"} />}
        </button>
      </div>
      {asTable ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-stone-500">
              <th className="py-1 font-medium"><Tr text={"Day"} /></th>
              <th className="py-1 text-right font-medium"><Tr text={"Items sold"} /></th>
              <th className="py-1 text-right font-medium"><Tr text={"Net sales"} /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {days.map((d) => (
              <tr key={d.date}>
                <td className="py-1.5"><ShopDate date={d.date} /></td>
                <td className="py-1.5 text-right tabular-nums">{Math.round(d.units)}</td>
                <td className="py-1.5 text-right tabular-nums">{formatMoney(d.netSales)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <div
            className="flex h-44 items-end gap-0.5 border-b border-stone-300"
            role="img"
            aria-label={t("Net sales by day, {from} to {to}", { from: formatShopDate(days[0].date, { locale }), to: formatShopDate(days.at(-1)!.date, { locale }) })}
            onMouseLeave={() => setHover(null)}
          >
            {days.map((d, i) => (
              <div
                key={d.date}
                className="flex h-full flex-1 items-end"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                tabIndex={0}
                aria-label={`${formatShopDate(d.date, { locale })}: ${formatMoney(d.netSales)}`}
              >
                <div
                  className={cn(
                    "w-full rounded-t-[4px] transition-colors",
                    hover === i ? "bg-brand-800" : "bg-brand-500",
                  )}
                  style={{ height: `${(d.netSales / max) * 100}%`, minHeight: d.netSales > 0 ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-0.5 text-[11px] text-stone-500">
            {days.map((d, i) => (
              <span key={d.date} className="flex-1 text-center">
                {i % showEvery === 0 ? formatShopDate(d.date, { locale }).split(", ")[1] : ""}
              </span>
            ))}
          </div>
          {hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg"
              style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
            >
              <span className="block font-medium"><ShopDate date={days[hover].date} /></span>
              {formatMoney(days[hover].netSales)} · {Math.round(days[hover].units)}{" "}<Tr text={"items"} /></div>
          )}
        </div>
      )}
    </div>
  );
}
