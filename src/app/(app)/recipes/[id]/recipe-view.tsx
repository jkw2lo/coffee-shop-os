"use client";

import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  Clock,
  Copy,
  History,
  Layers,
  MonitorPlay,
  Pencil,
  Printer,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn, LinkButton } from "@/components/ui";
import { duplicateRecipe, setRecipeArchived } from "@/lib/recipes/actions";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import { formatAmount, formatNumber } from "@/lib/recipes/format";
import type { RecipeDetail, RecipeDetailComponent } from "@/lib/recipes/types";

const SCALE_PRESETS = [0.5, 1, 2, 3, 4];

export function RecipeView({
  recipe,
  canEdit,
}: {
  recipe: RecipeDetail;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [variantId, setVariantId] = useState(recipe.variants[0]?.id ?? "");
  const [showAllSizes, setShowAllSizes] = useState(false);
  const [scale, setScale] = useState(1);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const hasSizes =
    recipe.variants.length > 1 ||
    (recipe.variants.length === 1 && recipe.variants[0].name !== "Standard");
  const canScale = recipe.type !== "drink";
  const archived = recipe.status === "archived";

  const ingredients = recipe.components.filter((c) => c.category !== "packaging");
  const packaging = recipe.components.filter((c) => c.category === "packaging");

  function onDuplicate() {
    setError(null);
    startTransition(async () => {
      const res = await duplicateRecipe(recipe.id);
      if (res.ok) router.push(`/recipes/${res.data.id}/edit`);
      else setError(res.error);
    });
  }

  function onArchive() {
    setError(null);
    startTransition(async () => {
      const res = await setRecipeArchived(recipe.id, !archived);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <article>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500 print:hidden">
        <Link href="/recipes" className="hover:text-stone-800">
          Recipes
        </Link>
        {recipe.category && (
          <>
            <ChevronRight className="size-4" />
            <span>{recipe.category}</span>
          </>
        )}
      </nav>

      <header className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{RECIPE_TYPE_LABELS[recipe.type]}</Badge>
            {recipe.status === "draft" && <Badge tone="amber">Draft</Badge>}
            {archived && <Badge>Archived</Badge>}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
            {recipe.name}
          </h1>
          {recipe.description && (
            <p className="mt-2 max-w-2xl text-stone-600">{recipe.description}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {canEdit && !archived && (
            <LinkButton href={`/recipes/${recipe.id}/edit`} variant="primary">
              <Pencil className="size-4" /> Edit
            </LinkButton>
          )}
          {!archived && (
            <LinkButton href={`/bar/${recipe.id}`} variant="secondary">
              <MonitorPlay className="size-4" /> Bar mode
            </LinkButton>
          )}
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" /> Print
          </Button>
          {canEdit && (
            <>
              <Button variant="secondary" onClick={onDuplicate} disabled={pending}>
                <Copy className="size-4" /> Duplicate
              </Button>
              <Button variant="ghost" onClick={onArchive} disabled={pending}>
                {archived ? (
                  <>
                    <ArchiveRestore className="size-4" /> Restore
                  </>
                ) : (
                  <>
                    <Archive className="size-4" /> Archive
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </header>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
        {recipe.yieldQty !== null && (
          <span className="flex items-center gap-1.5">
            <Layers className="size-4 text-stone-400" />
            Makes{" "}
            <strong className="font-semibold text-stone-900">
              {formatAmount(recipe.yieldQty, recipe.yieldUnit ?? "", scale)}
            </strong>
          </span>
        )}
        {recipe.prepMinutes !== null && (
          <span className="flex items-center gap-1.5">
            <Clock className="size-4 text-stone-400" />
            {recipe.prepMinutes} min hands-on
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <History className="size-4 text-stone-400" />
          Version {recipe.version}
        </span>
      </div>

      <AllergenPanel allergens={recipe.allergens} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
              <h2 className="font-semibold text-stone-900">Ingredients</h2>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                {canScale && (
                  <div className="flex items-center gap-1" aria-label="Scale batch">
                    <Scale className="mr-1 size-4 text-stone-400" />
                    {SCALE_PRESETS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setScale(s)}
                        aria-pressed={scale === s}
                        className={cn(
                          "h-8 min-w-10 rounded-md px-2 text-sm font-medium",
                          scale === s
                            ? "bg-brand-800 text-white"
                            : "bg-stone-100 text-stone-700 hover:bg-stone-200",
                        )}
                      >
                        ×{formatNumber(s)}
                      </button>
                    ))}
                  </div>
                )}
                {hasSizes && recipe.variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSizes((v) => !v)}
                    className="h-8 rounded-md px-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                  >
                    {showAllSizes ? "One size" : "Compare sizes"}
                  </button>
                )}
              </div>
            </div>

            {hasSizes && !showAllSizes && (
              <div
                className="flex gap-1 overflow-x-auto border-b border-stone-100 px-3 py-2 print:hidden"
                role="tablist"
                aria-label="Size"
              >
                {recipe.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={variantId === v.id}
                    onClick={() => setVariantId(v.id)}
                    className={cn(
                      "h-9 rounded-lg px-3 text-sm font-medium whitespace-nowrap",
                      variantId === v.id
                        ? "bg-brand-100 text-brand-900"
                        : "text-stone-600 hover:bg-stone-100",
                    )}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}

            {recipe.components.length === 0 ? (
              <p className="px-4 py-6 text-sm text-stone-500">No ingredients added yet.</p>
            ) : showAllSizes ? (
              <SizeGrid recipe={recipe} scale={scale} />
            ) : (
              <>
                <ComponentList
                  components={ingredients}
                  variantId={variantId}
                  scale={scale}
                />
                {packaging.some((c) => c.amounts[variantId] !== undefined) && (
                  <>
                    <h3 className="border-t border-stone-100 bg-stone-50/60 px-4 py-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                      Packaging
                    </h3>
                    <ComponentList
                      components={packaging}
                      variantId={variantId}
                      scale={scale}
                    />
                  </>
                )}
              </>
            )}
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-semibold text-stone-900">Steps</h2>
            {recipe.steps.length === 0 ? (
              <p className="text-sm text-stone-500">No steps added yet.</p>
            ) : (
              <ol className="space-y-3">
                {recipe.steps.map((s, i) => (
                  <li key={s.id} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {i + 1}
                    </span>
                    <p className="pt-0.5 text-stone-800">{s.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          {recipe.notes && (
            <Card className="bg-amber-50/60 p-4 ring-amber-200/70">
              <h2 className="mb-1.5 text-sm font-semibold text-amber-900">
                Standards & tips
              </h2>
              <p className="text-sm whitespace-pre-line text-amber-950/80">{recipe.notes}</p>
            </Card>
          )}

          {recipe.usedIn.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 text-sm font-semibold text-stone-900">
                Used in {recipe.usedIn.length} recipe{recipe.usedIn.length > 1 && "s"}
              </h2>
              <ul className="space-y-1">
                {recipe.usedIn.map((u) => (
                  <li key={u.id}>
                    <Link
                      href={`/recipes/${u.id}`}
                      className="text-sm text-brand-700 hover:text-brand-900 hover:underline"
                    >
                      {u.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-stone-500">
                Changes to this recipe flow into each of these.
              </p>
            </Card>
          )}

          <Card className="p-4 print:hidden">
            <h2 className="mb-2 text-sm font-semibold text-stone-900">History</h2>
            <ol className="space-y-2.5">
              {recipe.history.map((h) => (
                <li key={h.id} className="text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-stone-800">v{h.version}</span>
                    <span className="text-xs text-stone-500">
                      {new Date(h.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-stone-600">{h.changeNote}</p>
                  {h.changedBy && (
                    <p className="text-xs text-stone-400">by {h.changedBy}</p>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    </article>
  );
}

function AllergenPanel({ allergens }: { allergens: string[] }) {
  if (allergens.length === 0) {
    return (
      <p className="text-sm text-stone-500">
        No major allergens on the ingredients listed. Check for cross-contact before
        telling a customer it&apos;s allergen-free.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50/70 px-4 py-3 ring-1 ring-red-100">
      <span className="text-sm font-semibold text-red-800">Contains</span>
      {allergens.map((a) => (
        <Badge key={a} tone="red" className="bg-white">
          {a}
        </Badge>
      ))}
      <span className="text-xs text-red-700/70">From ingredients and sub-recipes</span>
    </div>
  );
}

function ComponentName({ c }: { c: RecipeDetailComponent }) {
  if (c.kind === "recipe") {
    return (
      <Link
        href={`/recipes/${c.refId}`}
        className="font-medium text-brand-800 hover:underline"
      >
        {c.name}
      </Link>
    );
  }
  return <span className="font-medium text-stone-900">{c.name}</span>;
}

function ComponentList({
  components,
  variantId,
  scale,
}: {
  components: RecipeDetailComponent[];
  variantId: string;
  scale: number;
}) {
  const rows = components.filter((c) => c.amounts[variantId] !== undefined);
  if (rows.length === 0) {
    return <p className="px-4 py-4 text-sm text-stone-500">Nothing for this size.</p>;
  }
  return (
    <ul className="divide-y divide-stone-100">
      {rows.map((c) => (
        <li key={c.id} className="flex items-baseline gap-4 px-4 py-2.5">
          <span className="w-24 shrink-0 text-right font-mono text-sm font-semibold text-stone-900 tabular-nums sm:w-28">
            {formatAmount(c.amounts[variantId], c.unit, scale)}
          </span>
          <span className="min-w-0">
            <ComponentName c={c} />
            {c.kind === "recipe" && (
              <span className="ml-2 text-xs text-stone-400">sub-recipe</span>
            )}
            {c.note && <span className="block text-sm text-stone-500">{c.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function SizeGrid({ recipe, scale }: { recipe: RecipeDetail; scale: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
            <th className="px-4 py-2 font-medium">Ingredient</th>
            {recipe.variants.map((v) => (
              <th key={v.id} className="px-3 py-2 text-right font-medium whitespace-nowrap">
                {v.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {recipe.components.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-2">
                <ComponentName c={c} />
              </td>
              {recipe.variants.map((v) => (
                <td
                  key={v.id}
                  className="px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums"
                >
                  {c.amounts[v.id] !== undefined ? (
                    formatAmount(c.amounts[v.id], c.unit, scale)
                  ) : (
                    <span className="text-stone-300">—</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
