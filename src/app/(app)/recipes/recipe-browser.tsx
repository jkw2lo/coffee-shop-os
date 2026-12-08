"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { RecipeType } from "@/db/schema";
import { Badge, cn, EmptyState, inputClass, LinkButton } from "@/components/ui";
import { RECIPE_TYPE_PLURAL } from "@/core/recipes/constants";
import type { RecipeListEntry } from "@/core/recipes/types";

type Filter = "all" | RecipeType;
const FILTERS: Filter[] = ["all", "drink", "food", "batch"];

type OnMenu = Record<string, { menus: string[]; available: boolean; displayName: string }>;

export function RecipeBrowser({ recipes, onMenu = {} }: { recipes: RecipeListEntry[]; onMenu?: OnMenu }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [menuOnly, setMenuOnly] = useState(false);
  const hasMenu = Object.keys(onMenu).length > 0;

  const counts = useMemo(() => {
    const live = recipes.filter((r) => r.status !== "archived");
    return {
      all: live.length,
      drink: live.filter((r) => r.type === "drink").length,
      food: live.filter((r) => r.type === "food").length,
      batch: live.filter((r) => r.type === "batch").length,
    };
  }, [recipes]);
  const archivedCount = recipes.length - counts.all;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = recipes.filter((r) => {
      if (!showArchived && r.status === "archived") return false;
      if (showArchived && r.status !== "archived") return false;
      if (filter !== "all" && r.type !== filter) return false;
      if (menuOnly && !onMenu[r.id]) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
    const byCategory = new Map<string, RecipeListEntry[]>();
    for (const r of matches) {
      const key = r.category || "Uncategorized";
      byCategory.set(key, [...(byCategory.get(key) ?? []), r]);
    }
    return [...byCategory].sort(([a], [b]) => a.localeCompare(b));
  }, [recipes, query, filter, showArchived, menuOnly, onMenu]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search recipes")}
            aria-label={t("Search recipes")}
            className={cn(inputClass, "h-10 pl-9")}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("Clear search")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div
          className="flex gap-1 overflow-x-auto rounded-lg bg-stone-200/60 p-1"
          role="tablist"
          aria-label={t("Recipe type")}
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                filter === f
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900",
              )}
            >
              {f === "all" ? <Tr text={"All"} /> : <Tr text={RECIPE_TYPE_PLURAL[f]} />}
              <span className="ml-1.5 text-stone-400">{counts[f]}</span>
            </button>
          ))}
        </div>
        {hasMenu && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input type="checkbox" checked={menuOnly} onChange={(e) => setMenuOnly(e.target.checked)} className="size-4 accent-brand-700" />
            <Tr text={"On the menu now"} />
          </label>
        )}
        {archivedCount > 0 && (
          <label className="flex items-center gap-2 text-sm text-stone-600 md:ml-auto">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="size-4 rounded border-stone-300 accent-brand-700"
            /><Tr text={"Show archived ({archivedCount})"} vars={{ archivedCount }} /></label>
        )}
      </div>

      {groups.length === 0 ? (
        recipes.length === 0 ? (
          <EmptyState
            title={t("No recipes yet")}
            description={t("Add your first drink, food item or batch recipe.")}
            action={
              <LinkButton href="/recipes/new" variant="primary"><Tr text={"New recipe"} /></LinkButton>
            }
          />
        ) : (
          <EmptyState
            title={t("No recipes match")}
            description={t("Try a different search or filter.")}
          />
        )
      ) : (
        <div className="space-y-8">
          {groups.map(([category, list]) => (
            <section key={category}>
              <h2 className="mb-3 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                {category}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((r) => (
                  <RecipeCard key={r.id} recipe={r} menu={onMenu[r.id]} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function RecipeCard({ recipe: r, menu }: { recipe: RecipeListEntry; menu?: OnMenu[string] }) {
  return (
    <Link
      href={`/recipes/${r.id}`}
      className="group flex flex-col rounded-xl bg-white p-4 ring-1 ring-stone-200 transition hover:ring-brand-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-stone-900 group-hover:text-brand-800">{r.name}</h3>
        {r.status === "draft" && <Badge tone="amber"><Tr text={"Draft"} /></Badge>}
        {r.status === "archived" && <Badge><Tr text={"Archived"} /></Badge>}
        {menu && (menu.available ? <Badge tone="green"><Tr text={"On menu"} /></Badge> : <Badge tone="red"><Tr text={"Sold out"} /></Badge>)}
      </div>
      {menu?.displayName && menu.displayName !== r.name && (
        <p className="text-xs text-stone-400"><Tr text={"On the board as “{name}”"} vars={{ name: menu.displayName }} /></p>
      )}
      {r.description && (
        <p className="mt-1 line-clamp-2 text-sm text-stone-500">{r.description}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        {r.variants.length > 1 || r.variants[0] !== "Standard"
          ? r.variants.map((v) => (
              <span
                key={v}
                className="rounded-md bg-stone-100 px-1.5 py-0.5 text-xs text-stone-600"
              >
                {v}
              </span>
            ))
          : null}
        {r.allergens.map((a) => (
          <Badge key={a} tone="red">
            <Tr text={a} />
          </Badge>
        ))}
      </div>
    </Link>
  );
}
