import { connection } from "next/server";
import type { Metadata } from "next";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/translate";
import { formatMoney } from "@/core/money";
import { RECIPE_TYPE_LABELS } from "@/core/recipes/constants";
import { formatNumber } from "@/core/recipes/format";
import { getRecipe, getRecipeList } from "@/lib/recipes/queries";
import { requireCapability } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Recipe binder" };

export default async function RecipeBinder() {
  await requireCapability("viewRecipes");
  await connection(); // the page is stamped with today's date
  const [list, t, locale, shop] = await Promise.all([getRecipeList(), getT(), getLocale(), getMainLocation()]);
  const active = list.filter((r) => r.status === "active");
  const recipes = (await Promise.all(active.map((r) => getRecipe(r.id)))).filter((r) => r !== null);
  const order = ["drink", "food", "batch"];
  recipes.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  return (
    <>
      <PrintToolbar title={t("Recipe binder")} note={t("{n} recipes", { n: recipes.length })} />
      <div className="mx-auto max-w-3xl px-6 pb-12 print:max-w-none print:px-0">
        <header className="mb-8 border-b-2 border-stone-900 pb-3">
          <h1 className="text-3xl font-bold">{shop.name}</h1>
          <p className="text-stone-600">
            {t("Recipe binder")} · {t("Printed {date}", { date: formatDate(locale, new Date(), { dateStyle: "long" }) })}
          </p>
        </header>
        {recipes.map((r) => (
          <article key={r.id} className="mb-10 break-inside-avoid print:mb-0 print:break-after-page">
            <div className="flex items-baseline justify-between gap-4 border-b border-stone-300 pb-1">
              <h2 className="text-2xl font-bold">{r.name}</h2>
              <p className="text-sm text-stone-500">
                {t(RECIPE_TYPE_LABELS[r.type])}
                {r.category && ` · ${r.category}`} · v{r.version}
              </p>
            </div>
            {r.description && <p className="mt-2 text-stone-700">{r.description}</p>}
            <p className="mt-2 text-sm">
              <span className="font-semibold">{t("Allergens")}: </span>
              {r.allergens.length ? r.allergens.map((a) => t(a)).join(", ") : t("None listed")}
              {r.yieldQty && (
                <span className="ml-4">
                  <span className="font-semibold">{t("Makes")}: </span>
                  {formatNumber(r.yieldQty)} {r.yieldUnit}
                </span>
              )}
            </p>
            <table className="mt-3 w-full border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-stone-900 text-left">
                  <th className="py-1 pr-2">{t("Ingredient")}</th>
                  {r.variants.map((v) => (
                    <th key={v.id} className="py-1 pr-2 text-right">
                      {v.name}
                      {v.price != null && <span className="block text-xs font-normal text-stone-500">{formatMoney(v.price)}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.components.map((c) => (
                  <tr key={c.id} className="border-b border-stone-200">
                    <td className="py-1 pr-2">
                      {c.name}
                      {c.note && <span className="text-stone-500"> ({c.note})</span>}
                    </td>
                    {r.variants.map((v) => (
                      <td key={v.id} className="py-1 pr-2 text-right tabular-nums">
                        {c.amounts[v.id] !== undefined ? `${formatNumber(c.amounts[v.id])} ${c.unit}` : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {r.steps.length > 0 && (
              <ol className="mt-4 list-decimal space-y-1 pl-6">
                {r.steps.map((s) => (
                  <li key={s.id}>{s.text}</li>
                ))}
              </ol>
            )}
            {r.notes && (
              <p className="mt-3 rounded border border-stone-300 p-2 text-sm">
                <span className="font-semibold">{t("Notes")}: </span>
                {r.notes}
              </p>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
