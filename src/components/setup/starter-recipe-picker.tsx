"use client";

import { Check } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Badge, Button, Card, LinkButton, cn } from "@/components/ui";
import { planStarterRecipes, RECIPE_TEMPLATES, TEMPLATE_GROUPS } from "@/lib/setup/recipe-templates";
import { addStarterRecipes } from "@/lib/setup/starter-actions";

const byName = new Map(RECIPE_TEMPLATES.map((t) => [t.name, t]));
const money = (n: number | null | undefined) => (n == null ? "" : `$${n.toFixed(2)}`);

export function StarterRecipePicker({
  recipeNames,
  itemNames,
}: {
  recipeNames: string[];
  itemNames: string[];
}) {
  const have = useMemo(() => new Set(recipeNames.map((n) => n.toLowerCase())), [recipeNames]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ recipes: number; items: number } | null>(null);

  const plan = useMemo(
    () => planStarterRecipes([...picked], recipeNames, itemNames),
    [picked, recipeNames, itemNames],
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
        <p className="font-semibold text-stone-900">
          Added {done.recipes} recipe{done.recipes === 1 ? "" : "s"}
          {done.items > 0 && ` and ${done.items} ingredient${done.items === 1 ? "" : "s"}`}
        </p>
        <p className="mt-1 text-sm text-stone-600">
          Open each one to match your own amounts, sizes and prices. Add vendor prices to your
          ingredients and the costs fill in by themselves.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <LinkButton href="/recipes">See recipes</LinkButton>
          <LinkButton href="/start" variant="primary">
            Back to setup
          </LinkButton>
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
              <h2 className="font-semibold text-stone-900">{g.title}</h2>
              <Button size="sm" variant="ghost" onClick={() => pickGroup(g.names)}>
                Pick all
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {g.names.map((name) => {
                const t = byName.get(name)!;
                const already = have.has(name.toLowerCase());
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
                        <span className="font-medium text-stone-900">{t.name}</span>
                        {already && <Badge>Already added</Badge>}
                        {auto && <Badge tone="brand">Needed</Badge>}
                      </span>
                      <span className="block text-sm text-stone-500">{t.blurb}</span>
                      <span className="mt-1 block text-xs text-stone-400">
                        {t.type === "batch"
                          ? `Makes ${t.yieldQty} ${t.yieldUnit}`
                          : (t.sizes ?? ["Standard"])
                              .map((s, i) => [s, money(t.prices?.[i])].filter(Boolean).join(" "))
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
              "Pick the drinks you serve. You can change everything afterwards."
            ) : (
              <>
                <span className="font-semibold text-stone-900">
                  {plan.create.length} recipe{plan.create.length === 1 ? "" : "s"}
                </span>
                {plan.addedForYou.length > 0 && ` (incl. ${plan.addedForYou.length} they need)`}
                {plan.newItems.length > 0 &&
                  ` and ${plan.newItems.length} new ingredient${plan.newItems.length === 1 ? "" : "s"}`}
              </>
            )}
          </p>
          {error && <p className="w-full text-sm text-red-600">{error}</p>}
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
            {pending ? "Adding…" : "Add to my recipes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
