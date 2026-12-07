import { connection } from "next/server";
import type { Metadata } from "next";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/translate";
import { getFeatures } from "@/lib/feature-settings";
import { getSop, getSopList } from "@/lib/playbook/queries";
import { requireCapability } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Procedures binder" };

export default async function ProceduresBinder() {
  await requireCapability("viewPlaybook");
  await connection(); // the page is stamped with today's date
  const [list, t, locale, shop, features] = await Promise.all([getSopList(), getT(), getLocale(), getMainLocation(), getFeatures()]);
  if (!features.on.procedures) redirect("/data");
  const sops = (await Promise.all(list.filter((s) => s.status === "active").map((s) => getSop(s.id)))).filter((s) => s !== null);
  sops.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));

  return (
    <>
      <PrintToolbar title={t("Procedures binder")} note={t("{n} procedures", { n: sops.length })} />
      <div className="mx-auto max-w-3xl px-6 pb-12 print:max-w-none print:px-0">
        <header className="mb-8 border-b-2 border-stone-900 pb-3">
          <h1 className="text-3xl font-bold">{shop.name}</h1>
          <p className="text-stone-600">
            {t("Procedures binder")} · {t("Printed {date}", { date: formatDate(locale, new Date(), { dateStyle: "long" }) })}
          </p>
        </header>
        {sops.map((s) => (
          <article key={s.id} className="mb-10 break-inside-avoid print:mb-0 print:break-after-page">
            <div className="flex items-baseline justify-between gap-4 border-b border-stone-300 pb-1">
              <h2 className="text-2xl font-bold">{s.title}</h2>
              <p className="text-sm text-stone-500">
                {s.category && `${s.category} · `}v{s.version}
              </p>
            </div>
            {s.summary && <p className="mt-2 text-stone-700">{s.summary}</p>}
            <ol className="mt-4 list-decimal space-y-2 pl-6">
              {s.steps.map((st) => (
                <li key={st.id}>
                  {st.text}
                  {st.note && <p className="text-sm text-stone-600">{st.note}</p>}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </>
  );
}
