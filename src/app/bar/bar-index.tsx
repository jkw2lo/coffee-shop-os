"use client";

import { Tr } from "@/components/tr";
import Link from "next/link";
import { useState } from "react";
import type { RecipeType } from "@/db/schema";
import { cn } from "@/components/ui";
import { RECIPE_TYPE_PLURAL } from "@/core/recipes/constants";
import type { RecipeListEntry } from "@/core/recipes/types";

const TYPES: RecipeType[] = ["drink", "food", "batch"];

export function BarIndex({
  recipes,
  onMenu = {},
}: {
  recipes: RecipeListEntry[];
  onMenu?: Record<string, { menus: string[]; available: boolean }>;
}) {
  const available = TYPES.filter((t) => recipes.some((r) => r.type === t));
  const [type, setType] = useState<RecipeType>(available[0] ?? "drink");
  const shown = recipes.filter((r) => r.type === type);

  const groups = new Map<string, RecipeListEntry[]>();
  for (const r of shown) {
    const key = r.category || "Other";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  return (
    <>
      <div className="mb-8 flex gap-2" role="tablist">
        {available.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={type === t}
            onClick={() => setType(t)}
            className={cn(
              "h-14 rounded-xl px-6 text-xl font-semibold",
              type === t
                ? "bg-brand-300 text-brand-950"
                : "bg-white/5 text-brand-100 hover:bg-white/10",
            )}
          >
            <Tr text={RECIPE_TYPE_PLURAL[t]} />
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="text-xl text-brand-200/70"><Tr text={"No published recipes yet."} /></p>
      )}

      <div className="space-y-8">
        {[...groups].map(([category, list]) => (
          <section key={category}>
            <h2 className="mb-3 text-sm font-semibold tracking-widest text-brand-300/70 uppercase">
              {category}
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {list.map((r) => (
                <Link
                  key={r.id}
                  href={`/bar/${r.id}`}
                  className="flex min-h-28 flex-col justify-between rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 hover:bg-white/10 active:bg-white/15"
                >
                  <span className="text-2xl leading-tight font-semibold text-white">
                    {r.name}
                  </span>
                  {onMenu[r.id] && !onMenu[r.id].available && (
                    <span className="mt-2 w-fit rounded-full bg-red-500/20 px-3 py-1 text-sm font-semibold text-red-200"><Tr text={"Sold out"} /></span>
                  )}
                  {r.allergens.length > 0 && (
                    <span className="mt-3 text-sm text-red-300">
                      {r.allergens.map((a, i) => <span key={a}>{i > 0 && " · "}<Tr text={a} /></span>)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
