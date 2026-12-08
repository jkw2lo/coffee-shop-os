"use client";

import { formatMoney } from "@/core/money";
import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { Check } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Badge, Button, Card, LinkButton, cn } from "@/components/ui";
import { planStarterRecipes, RECIPE_TEMPLATES, TEMPLATE_GROUPS } from "@/core/setup/recipe-templates";
import { addStarterRecipes } from "@/lib/setup/starter-actions";

const byName = new Map(RECIPE_TEMPLATES.map((t) => [t.name, t]));
const money = (n: number | null | undefined) => (n == null ? "" : formatMoney(n));

export function StarterRecipePicker({
  recipeNames,
  itemNames,
}: {
  recipeNames: string[];
  itemNames: string[];
}) {
  const t = useT();
  const have = useMemo(() => new Set(recipeNames.map((n) => n.toLowerCase())), [recipeNames]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ recipes: number; items: number } | null>(null);

  const plan = useMemo(
    () => planStarterRecipes([...picked], recipeNames, itemNames, t),
    [picked, recipeNames, itemNames, t],
  );

  const toggle = (name: string) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const pickGroup = (names: string[]) =>
    setPicked((s) => new Set([...s, ...names.filter((n) => !have.has(n.toLowerCase()))]));

  if (done) {
    return (
      <Card className="p-6 text-center">
        <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-5" />
        </span>
        <p className="font-semibold text-stone-900">{done.recipes === 1 ? <Tr text={"Added {recipes} recipe"} vars={{ recipes: done.recipes }} /> : <Tr text={"Added {recipes} recipes"} vars={{ recipes: done.recipes }} />}
          {done.items > 0 && ` ${t(done.items === 1 ? "and {n} ingredient" : "and {n} ingredients", { n: done.items })}`}
        </p>
        <p className="mt-1 text-sm text-stone-600"><Tr text={"Open each one to match your own amounts, sizes and prices. Add vendor prices to your ingredients and the costs fill in by themselves."} /></p>
        <div className="mt-4 flex justify-center gap-2">
          <LinkButton href="/recipes"><Tr text={"See recipes"} /></LinkButton>
          <LinkButton href="/start" variant="primary"><Tr text={"Back to setup"} /></LinkButton>
        </div>
      </Card>
    );
  }

  return (
    <div className="pb-24">
      <div className="space-y-6">
        {TEMPLATE_GROUPS.map((g) => (
          <section key={g.title}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold text-stone-900">{t(g.title)}</h2>
              <Button size="sm" variant="ghost" onClick={() => pickGroup(g.names)}><Tr text={"Pick all"} /></Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {g.names.map((name) => {
                const tpl = byName.get(name)!;
                const already = have.has(name.toLowerCase()) || have.has(t(name).toLowerCase());
                const on = picked.has(name);
                const auto = !on && plan.addedForYou.includes(name);
                return (
                  <label
                    key={name}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-xl bg-white p-3 ring-1 transition-colors",
                      already
                        ? "cursor-default bg-stone-50 ring-stone-200"
                        : on
                          ? "ring-2 ring-brand-600"
                          : "ring-stone-200 hover:ring-brand-300",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-brand-800"
                      checked={on || already || auto}
                      disabled={already}
                      onChange={() => toggle(name)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-stone-900">{t(tpl.name)}</span>
                        {already && <Badge><Tr text={"Already added"} /></Badge>}
                        {auto && <Badge tone="brand"><Tr text={"Needed"} /></Badge>}
                      </span>
                      <span className="block text-sm text-stone-500">{t(tpl.blurb)}</span>
                      <span className="mt-1 block text-xs text-stone-400">
                        {tpl.type === "batch"
                          ? t("Makes {qty} {unit}", { qty: tpl.yieldQty ?? "", unit: tpl.yieldUnit ?? "" })
                          : (tpl.sizes ?? ["Standard"])
                              .map((s, i) => [t(s), money(tpl.prices?.[i])].filter(Boolean).join(" "))
                              .join(" · ")}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
          <p className="flex-1 text-sm text-stone-600">
            {plan.create.length === 0 ? (
              <Tr text={"Pick the drinks you serve. You can change everything afterwards."} />
            ) : (
              <>
                <span className="font-semibold text-stone-900">{plan.create.length === 1 ? <Tr text={"{length} recipe"} vars={{ length: plan.create.length }} /> : <Tr text={"{length} recipes"} vars={{ length: plan.create.length }} />}
                </span>
                {plan.addedForYou.length > 0 && ` ${t("(incl. {n} they need)", { n: plan.addedForYou.length })}`}
                {plan.newItems.length > 0 &&
                  ` ${t(plan.newItems.length === 1 ? "and {n} new ingredient" : "and {n} new ingredients", { n: plan.newItems.length })}`}
              </>
            )}
          </p>
          {error && <p className="w-full text-sm text-red-600"><Tr text={error} /></p>}
          <Button
            variant="primary"
            disabled={pending || plan.create.length === 0}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const res = await addStarterRecipes([...picked]);
                if (res.ok) setDone(res.data);
                else setError(res.error);
              })
            }
          >
            {pending ? <Tr text={"Adding…"} /> : <Tr text={"Add to my recipes"} />}
          </Button>
        </div>
      </div>
    </div>
  );
}
