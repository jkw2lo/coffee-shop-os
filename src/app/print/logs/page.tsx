import { AlertTriangle, Check } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { getLocale, getT } from "@/i18n/server";
import { formatTime } from "@/i18n/translate";
import { DATASETS } from "@/lib/data/datasets";
import { shopToday } from "@/core/data/dates";
import { getFeatures } from "@/lib/feature-settings";
import { formatShopDate } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Food safety log" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function FoodSafetyLog({ searchParams }: PageProps<"/print/logs">) {
  await connection();
  const [user, features, shop, t, locale, sp] = await Promise.all([
    getCurrentUser(),
    getFeatures(),
    getMainLocation(),
    getT(),
    getLocale(),
    searchParams,
  ]);
  if (!(user.can.editPlaybook || user.can.viewReports) || !features.on.checklists) redirect("/?denied=1");
  const to = typeof sp.to === "string" && DATE.test(sp.to) ? sp.to : shopToday(shop.timezone);
  const from = typeof sp.from === "string" && DATE.test(sp.from) ? sp.from : shopToday(shop.timezone, -30);

  const rows = (await DATASETS.find((d) => d.id === "checklist-log")!.load()).filter(
    (r) => String(r.date) >= from && String(r.date) <= to,
  );
  const byDate = new Map<string, Map<string, typeof rows>>();
  for (const r of rows) {
    const d = String(r.date);
    const c = String(r.checklist);
    if (!byDate.has(d)) byDate.set(d, new Map());
    const m = byDate.get(d)!;
    m.set(c, [...(m.get(c) ?? []), r]);
  }
  const dates = [...byDate.keys()].sort();
  const flagged = rows.filter((r) => r.outOfRange).length;

  return (
    <>
      <PrintToolbar
        title={t("Food safety log")}
        note={`${formatShopDate(from, { year: true, locale })} – ${formatShopDate(to, { year: true, locale })}`}
      />
      <div className="mx-auto max-w-4xl px-6 pb-12 text-sm print:max-w-none print:px-0">
        <header className="mb-6 border-b-2 border-stone-900 pb-3">
          <h1 className="text-2xl font-bold">{shop.name}</h1>
          <p className="text-stone-600">
            {t("Food safety log")} · {formatShopDate(from, { year: true, locale })} – {formatShopDate(to, { year: true, locale })}
          </p>
          <p className="mt-1 text-stone-600">
            {t("{n} entries on {days} days, {flagged} out of range.", { n: rows.length, days: dates.length, flagged })}
          </p>
        </header>
        {dates.length === 0 && <p className="text-stone-500">{t("Nothing recorded in these dates.")}</p>}
        {dates.map((d) => (
          <section key={d} className="mb-6 break-inside-avoid">
            <h2 className="mb-2 border-b border-stone-400 text-base font-bold">{formatShopDate(d, { year: true, locale })}</h2>
            {[...byDate.get(d)!.entries()].map(([checklist, items]) => (
              <div key={checklist} className="mb-3">
                <h3 className="font-semibold">{checklist}</h3>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-stone-300 text-left text-xs text-stone-500">
                      <th className="py-0.5 pr-2 font-medium">{t("Item")}</th>
                      <th className="py-0.5 pr-2 font-medium">{t("Result")}</th>
                      <th className="py-0.5 pr-2 font-medium">{t("Limits")}</th>
                      <th className="py-0.5 pr-2 font-medium">{t("Corrective action")}</th>
                      <th className="py-0.5 pr-2 font-medium">{t("By")}</th>
                      <th className="py-0.5 font-medium">{t("Time")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((r, i) => (
                      <tr key={i} className={r.outOfRange ? "bg-amber-50 font-semibold" : "border-b border-stone-100"}>
                        <td className="py-0.5 pr-2">{String(r.item)}</td>
                        <td className="py-0.5 pr-2">
                          {r.outOfRange && <AlertTriangle className="mr-1 inline size-3.5" />}
                          {r.reading !== null ? `${r.reading} ${r.unit}` : r.done ? <Check className="inline size-3.5" /> : String(r.text || "")}
                        </td>
                        <td className="py-0.5 pr-2 text-stone-500">{r.limits ? `${r.limits} ${r.unit}` : ""}</td>
                        <td className="py-0.5 pr-2">{String(r.action || "")}</td>
                        <td className="py-0.5 pr-2">{String(r.by || "")}</td>
                        <td className="py-0.5 tabular-nums">{typeof r.at === "number" ? formatTime(locale, r.at) : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        ))}
        <footer className="mt-10 grid grid-cols-2 gap-8 border-t border-stone-400 pt-6">
          <p>{t("Reviewed by")}: ______________________</p>
          <p>{t("Date")}: ______________________</p>
        </footer>
      </div>
    </>
  );
}
