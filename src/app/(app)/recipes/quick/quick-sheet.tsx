"use client";

import { Printer, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { RecipeType } from "@/db/schema";
import { Button, cn, EmptyState, inputClass } from "@/components/ui";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { RECIPE_TYPE_PLURAL } from "@/core/recipes/constants";
import { formatNumber } from "@/core/recipes/format";

export type QuickRecipe = {
  id: string;
  name: string;
  type: RecipeType;
  category: string;
  allergens: string[];
  yield: { qty: number; unit: string } | null;
  variants: { id: string; name: string }[];
  rows: { id: string; name: string; unit: string; note: string; packaging: boolean; amounts: Record<string, number> }[];
  steps: string[];
};

type Filter = "all" | RecipeType;
const FILTERS: Filter[] = ["all", "drink", "food", "batch"];

const chip = (on: boolean) =>
  cn(
    "shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition touch:py-2",
    on ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-700 ring-stone-200 hover:bg-stone-50",
  );

export function QuickSheet({ recipes }: { recipes: QuickRecipe[] }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [size, setSize] = useState("");
  const [packaging, setPackaging] = useState(false);
  const [steps, setSteps] = useState(false);

  // Sizes most recipes share come first (12 oz hot, 16 oz iced…).
  const sizes = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of recipes) for (const v of r.variants) if (r.variants.length > 1) count.set(v.name, (count.get(v.name) ?? 0) + 1);
    return [...count.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([name]) => name).slice(0, 8);
  }, [recipes]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = recipes.filter(
      (r) =>
        (filter === "all" || r.type === filter) &&
        (!size || r.variants.some((v) => v.name === size)) &&
        (!q || r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.rows.some((c) => c.name.toLowerCase().includes(q))),
    );
    const out: { key: string; title: string; recipes: QuickRecipe[] }[] = [];
    for (const r of shown) {
      const key = `${r.type}:${r.category}`;
      const last = out.at(-1);
      if (last?.key === key) last.recipes.push(r);
      else out.push({ key, title: r.category || t(RECIPE_TYPE_PLURAL[r.type]), recipes: [r] });
    }
    return out;
  }, [recipes, query, filter, size, t]);

  return (
    <div className="space-y-5">
      <div className="sticky top-14 z-10 -mx-4 space-y-2 bg-stone-50/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10 print:hidden">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Find a drink or ingredient…")}
              aria-label={t("Find a drink or ingredient…")}
              className={cn(inputClass, "pl-9")}
            />
          </div>
          <Button variant="secondary" onClick={() => window.print()} className="hidden sm:inline-flex">
            <Printer className="size-4" /> <Tr text={"Print"} />
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button key={f} type="button" className={chip(filter === f)} onClick={() => setFilter(f)}>
              {f === "all" ? t("All") : t(RECIPE_TYPE_PLURAL[f])}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-stone-200" />
          <button type="button" className={chip(packaging)} aria-pressed={packaging} onClick={() => setPackaging((p) => !p)}>
            <Tr text={"Cups & lids"} />
          </button>
          <button type="button" className={chip(steps)} aria-pressed={steps} onClick={() => setSteps((s) => !s)}>
            <Tr text={"Steps"} />
          </button>
        </div>
        {sizes.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label={t("Size")} data-tour="sizes">
            <span className="shrink-0 text-xs font-medium text-stone-500"><Tr text={"Size"} /></span>
            <button type="button" className={chip(!size)} onClick={() => setSize("")}>
              <Tr text={"All sizes"} />
            </button>
            {sizes.map((s) => (
              <button key={s} type="button" className={chip(size === s)} onClick={() => setSize(size === s ? "" : s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title={t("No recipes match")}
          description={t("Try another word, or clear the filters.")}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setFilter("all");
                setSize("");
              }}
            >
              <X className="size-4" /> <Tr text={"Clear filters"} />
            </Button>
          }
        />
      ) : (
        groups.map((g) => (
          <section key={g.key} className="break-inside-avoid-page">
            <h2 className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">{g.title}</h2>
            <div className="gap-3 sm:columns-2 xl:columns-3 print:columns-2">
              {g.recipes.map((r) => (
                <QuickCard key={r.id} recipe={r} size={size} packaging={packaging} steps={steps} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function QuickCard({ recipe: r, size, packaging, steps }: { recipe: QuickRecipe; size: string; packaging: boolean; steps: boolean }) {
  const t = useT();
  const variants = size ? r.variants.filter((v) => v.name === size) : r.variants;
  const rows = r.rows.filter((c) => (packaging || !c.packaging) && variants.some((v) => c.amounts[v.id] !== undefined));
  const multi = variants.length > 1;
  return (
    <article className="mb-3 break-inside-avoid rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200 print:shadow-none">
      <div className="flex items-baseline justify-between gap-2">
        <Link href={`/recipes/${r.id}`} className="font-semibold text-stone-900 hover:text-brand-800">
          {r.name}
        </Link>
        {r.yield && (
          <span className="shrink-0 text-xs text-stone-500">
            <Tr text={"Makes {amount}"} vars={{ amount: `${formatNumber(r.yield.qty)} ${r.yield.unit}` }} />
          </span>
        )}
      </div>
      {r.allergens.length > 0 && <p className="text-xs text-amber-800">{r.allergens.map((a) => t(a)).join(" · ")}</p>}
      {rows.length > 0 && (
        <table className="mt-2 w-full text-sm">
          {multi && (
            <thead>
              <tr className="text-xs text-stone-500">
                <th className="py-0.5 text-left font-normal">
                  <span className="sr-only"><Tr text={"Ingredient"} /></span>
                </th>
                {variants.map((v) => (
                  <th key={v.id} className="py-0.5 pl-2 text-right font-medium whitespace-nowrap">
                    {v.name}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-stone-100">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="py-1 pr-1 text-stone-800">
                  {c.name}
                  {c.note && <span className="text-xs text-stone-500"> · {c.note}</span>}
                </td>
                {variants.map((v) => (
                  <td key={v.id} className="py-1 pl-2 text-right font-medium whitespace-nowrap text-stone-900 tabular-nums">
                    {c.amounts[v.id] !== undefined ? (
                      <>
                        {formatNumber(c.amounts[v.id])} <span className="text-xs font-normal text-stone-500">{c.unit}</span>
                      </>
                    ) : (
                      <span className="text-stone-300">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {steps && r.steps.length > 0 && (
        <ol className="mt-2 list-decimal space-y-0.5 border-t border-stone-100 pt-2 pl-5 text-xs text-stone-700">
          {r.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
    </article>
  );
}
