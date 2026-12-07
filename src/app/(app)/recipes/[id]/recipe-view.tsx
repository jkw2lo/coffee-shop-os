"use client";

import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { InfoTip } from "@/components/info-tip";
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
import { StepPhoto } from "@/components/step-photo";
import type { RecipeCost, VariantCost } from "@/lib/costing";
import { formatMoney, formatPercent } from "@/lib/money";
import type { RecipeDetail, RecipeDetailComponent } from "@/lib/recipes/types";

const SCALE_PRESETS = [0.5, 1, 2, 3, 4];

export function RecipeView({
  recipe,
  canEdit,
  cost,
}: {
  recipe: RecipeDetail;
  canEdit: boolean;
  /** Present only for people allowed to see costs. */
  cost: RecipeCost | null;
}) {
  const t = useT();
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

  const variantCost = cost?.variants.find((v) => v.variantId === variantId) ?? null;
  const lineCosts = new Map(
    (variantCost?.lines ?? []).map((l) => [l.componentId, l]),
  );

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
        <Link href="/recipes" className="hover:text-stone-800"><Tr text={"Recipes"} /></Link>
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
            <Badge tone="brand"><Tr text={RECIPE_TYPE_LABELS[recipe.type]} /></Badge>
            {recipe.status === "draft" && <Badge tone="amber"><Tr text={"Draft"} /></Badge>}
            {archived && <Badge><Tr text={"Archived"} /></Badge>}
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
              <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
          )}
          {!archived && (
            <LinkButton href={`/bar/${recipe.id}`} variant="secondary">
              <MonitorPlay className="size-4" />{" "}<Tr text={"Bar mode"} /></LinkButton>
          )}
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="size-4" />{" "}<Tr text={"Print"} /></Button>
          {canEdit && (
            <>
              <Button variant="secondary" onClick={onDuplicate} disabled={pending}>
                <Copy className="size-4" />{" "}<Tr text={"Duplicate"} /></Button>
              <Button variant="ghost" onClick={onArchive} disabled={pending}>
                {archived ? (
                  <>
                    <ArchiveRestore className="size-4" />{" "}<Tr text={"Restore"} /></>
                ) : (
                  <>
                    <Archive className="size-4" />{" "}<Tr text={"Archive"} /></>
                )}
              </Button>
            </>
          )}
        </div>
      </header>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><Tr text={error} /></p>
      )}

      <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
        {recipe.yieldQty !== null && (
          <span className="flex items-center gap-1.5">
            <Layers className="size-4 text-stone-400" /><Tr text={"Makes"} />{" "}
            <strong className="font-semibold text-stone-900">
              {formatAmount(recipe.yieldQty, recipe.yieldUnit ?? "", scale)}
            </strong>
          </span>
        )}
        {recipe.prepMinutes !== null && (
          <span className="flex items-center gap-1.5">
            <Clock className="size-4 text-stone-400" /><Tr text={"{prepMinutes} min hands-on"} vars={{ prepMinutes: recipe.prepMinutes }} /></span>
        )}
        <span className="flex items-center gap-1.5">
          <History className="size-4 text-stone-400" /><Tr text={"Version {version}"} vars={{ version: recipe.version }} /></span>
      </div>

      <AllergenPanel allergens={recipe.allergens} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
              <h2 className="font-semibold text-stone-900"><Tr text={"Ingredients"} /></h2>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                {canScale && (
                  <div className="flex items-center gap-1" aria-label={t("Scale batch")}>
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
                    {showAllSizes ? <Tr text={"One size"} /> : <Tr text={"Compare sizes"} />}
                  </button>
                )}
              </div>
            </div>

            {hasSizes && !showAllSizes && (
              <div
                className="flex gap-1 overflow-x-auto border-b border-stone-100 px-3 py-2 print:hidden"
                role="tablist"
                aria-label={t("Size")}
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
              <p className="px-4 py-6 text-sm text-stone-500"><Tr text={"No ingredients added yet."} /></p>
            ) : showAllSizes ? (
              <SizeGrid recipe={recipe} scale={scale} cost={cost} />
            ) : (
              <>
                <ComponentList
                  components={ingredients}
                  variantId={variantId}
                  scale={scale}
                  lineCosts={cost ? lineCosts : null}
                />
                {packaging.some((c) => c.amounts[variantId] !== undefined) && (
                  <>
                    <h3 className="border-t border-stone-100 bg-stone-50/60 px-4 py-2 text-xs font-semibold tracking-wider text-stone-500 uppercase"><Tr text={"Packaging"} /></h3>
                    <ComponentList
                      components={packaging}
                      variantId={variantId}
                      scale={scale}
                      lineCosts={cost ? lineCosts : null}
                    />
                  </>
                )}
              </>
            )}
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Steps"} /></h2>
            {recipe.steps.length === 0 ? (
              <p className="text-sm text-stone-500"><Tr text={"No steps added yet."} /></p>
            ) : (
              <ol className="space-y-3">
                {recipe.steps.map((s, i) => (
                  <li key={s.id} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {i + 1}
                    </span>
                    <div className="pt-0.5">
                      <p className="text-stone-800">{s.text}</p>
                      {s.photo && <StepPhoto name={s.photo} alt={t("Step {n}: {text}", { n: i + 1, text: s.text })} />}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          {cost && variantCost && (
            <CostCard
              recipe={recipe}
              cost={variantCost}
              scale={scale}
              sizeName={hasSizes ? recipe.variants.find((v) => v.id === variantId)?.name : undefined}
            />
          )}
          {recipe.notes && (
            <Card className="bg-amber-50/60 p-4 ring-amber-200/70">
              <h2 className="mb-1.5 text-sm font-semibold text-amber-900"><Tr text={"Standards & tips"} /></h2>
              <p className="text-sm whitespace-pre-line text-amber-950/80">{recipe.notes}</p>
            </Card>
          )}

          {recipe.usedIn.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 text-sm font-semibold text-stone-900">{recipe.usedIn.length > 1 ? <Tr text={"Used in {length} recipes"} vars={{ length: recipe.usedIn.length }} /> : <Tr text={"Used in {length} recipe"} vars={{ length: recipe.usedIn.length }} />}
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
              <p className="mt-2 text-xs text-stone-500"><Tr text={"Changes to this recipe flow into each of these."} /></p>
            </Card>
          )}

          <Card className="p-4 print:hidden">
            <h2 className="mb-2 text-sm font-semibold text-stone-900"><Tr text={"History"} /></h2>
            <ol className="space-y-2.5">
              {recipe.history.map((h) => (
                <li key={h.id} className="text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-stone-800"><Tr text={"v{version}"} vars={{ version: h.version }} /></span>
                    <span className="text-xs text-stone-500">
                      <LocalDate value={h.createdAt} options={{
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }} />
                    </span>
                  </div>
                  <p className="text-stone-600">{h.changeNote}</p>
                  {h.changedBy && (
                    <p className="text-xs text-stone-400"><Tr text={"by {changedBy}"} vars={{ changedBy: h.changedBy }} /></p>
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
      <p className="text-sm text-stone-500"><Tr text={"No major allergens on the ingredients listed. Check for cross-contact before telling a customer it's allergen-free."} /></p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50/70 px-4 py-3 ring-1 ring-red-100">
      <span className="flex items-center gap-1 text-sm font-semibold text-red-800"><Tr text={"Contains"} />{" "}<InfoTip id="recipe.allergens" /></span>
      {allergens.map((a) => (
        <Badge key={a} tone="red" className="bg-white">
          <Tr text={a} />
        </Badge>
      ))}
      <span className="text-xs text-red-700/70"><Tr text={"From ingredients and sub-recipes"} /></span>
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
  lineCosts,
}: {
  components: RecipeDetailComponent[];
  variantId: string;
  scale: number;
  lineCosts: Map<string, { cost: number | null; problem?: string }> | null;
}) {
  const rows = components.filter((c) => c.amounts[variantId] !== undefined);
  if (rows.length === 0) {
    return <p className="px-4 py-4 text-sm text-stone-500"><Tr text={"Nothing for this size."} /></p>;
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
              <span className="ml-2 text-xs text-stone-400"><Tr text={"sub-recipe"} /></span>
            )}
            {c.note && <span className="block text-sm text-stone-500">{c.note}</span>}
          </span>
          {lineCosts && (
            <span
              className="ml-auto shrink-0 pl-2 text-sm text-stone-500 tabular-nums print:hidden"
              title={lineCosts.get(c.id)?.problem}
            >
              {lineCosts.get(c.id)?.cost != null ? (
                formatMoney(lineCosts.get(c.id)!.cost! * scale)
              ) : (
                <span className="text-amber-600"><Tr text={"no cost"} /></span>
              )}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function SizeGrid({
  recipe,
  scale,
  cost,
}: {
  recipe: RecipeDetail;
  scale: number;
  cost: RecipeCost | null;
}) {
  const byVariant = new Map(cost?.variants.map((v) => [v.variantId, v]) ?? []);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
            <th className="px-4 py-2 font-medium"><Tr text={"Ingredient"} /></th>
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
        {cost && (
          <tfoot className="border-t-2 border-stone-200 text-stone-700">
            <tr>
              <th className="px-4 py-2 text-left font-medium"><Tr text={"Cost per serving"} /></th>
              {recipe.variants.map((v) => {
                const vc = byVariant.get(v.id);
                return (
                  <td key={v.id} className="px-3 py-2 text-right tabular-nums">
                    {vc ? formatMoney(vc.costPerServing) : "—"}
                    {vc && !vc.complete && <span className="text-amber-600">*</span>}
                  </td>
                );
              })}
            </tr>
            <tr>
              <th className="px-4 py-2 text-left font-medium"><Tr text={"Menu price"} /></th>
              {recipe.variants.map((v) => (
                <td key={v.id} className="px-3 py-2 text-right tabular-nums">
                  {formatMoney(v.price)}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-4 py-2 text-left font-medium"><Tr text={"Margin"} /></th>
              {recipe.variants.map((v) => (
                <td key={v.id} className="px-3 py-2 text-right font-semibold tabular-nums">
                  {formatPercent(byVariant.get(v.id)?.margin)}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function CostCard({
  recipe,
  cost,
  scale,
  sizeName,
}: {
  recipe: RecipeDetail;
  cost: VariantCost;
  scale: number;
  sizeName?: string;
}) {
  const t = useT();
  const problems = [...new Set(cost.lines.map((l) => l.problem).filter(Boolean))];
  const isBatch = recipe.type === "batch";
  const perServingLabel =
    cost.servings > 1 ? t("Cost per {unit}", { unit: recipe.yieldUnit ?? t("serving") }) : t("Cost per serving");

  return (
    <Card className="p-4 print:hidden">
      <h2 className="mb-2 flex items-baseline justify-between text-sm font-semibold text-stone-900">
        <span className="flex items-center gap-1"><Tr text={"Cost"} />{" "}<InfoTip id="recipe.cost" /></span>
        {sizeName && <span className="font-normal text-stone-500">{sizeName}</span>}
      </h2>
      <dl className="divide-y divide-stone-100 text-sm">
        {(isBatch || cost.servings > 1 || scale !== 1) && (
          <div className="flex justify-between py-1.5">
            <dt className="text-stone-500"><Tr text={"Batch cost"} />{scale !== 1 && ` (×${scale})`}
            </dt>
            <dd className="font-medium text-stone-900 tabular-nums">
              {formatMoney(cost.batchCost * scale)}
            </dd>
          </div>
        )}
        {isBatch && recipe.yieldQty ? (
          <div className="flex justify-between py-1.5">
            <dt className="text-stone-500"><Tr text={"Per"} />{" "}{recipe.yieldUnit ?? <Tr text={"batch"} />}</dt>
            <dd className="font-medium text-stone-900 tabular-nums">
              {formatMoney(cost.batchCost / recipe.yieldQty)}
            </dd>
          </div>
        ) : (
          <div className="flex justify-between py-1.5">
            <dt className="text-stone-500">{perServingLabel}</dt>
            <dd className="font-semibold text-stone-900 tabular-nums">
              {formatMoney(cost.costPerServing)}
            </dd>
          </div>
        )}
        {cost.price !== null && (
          <>
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500"><Tr text={"Menu price"} /></dt>
              <dd className="text-stone-900 tabular-nums">{formatMoney(cost.price)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-stone-500"><Tr text={"Margin"} /></dt>
              <dd className="font-semibold text-stone-900 tabular-nums">
                {formatPercent(cost.margin)}
                <span className="ml-1.5 font-normal text-stone-500"><Tr text={"({costRatio} cost)"} vars={{ costRatio: formatPercent(cost.costRatio) }} /></span>
              </dd>
            </div>
          </>
        )}
      </dl>
      {!isBatch && cost.price === null && (
        <p className="mt-2 text-xs text-stone-500"><Tr text={"Add a menu price when editing to see margin."} /></p>
      )}
      {!cost.complete && (
        <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <p className="font-medium"><Tr text={"Partial cost. Missing:"} /></p>
          <ul className="mt-1 list-disc pl-4">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <Link href="/stock/items" className="mt-1 inline-block font-medium underline"><Tr text={"Add prices in Stock"} /></Link>
        </div>
      )}
    </Card>
  );
}
