"use client";

import { Check, Wand2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { autoMatchUnmapped, saveMapping } from "@/lib/sales/actions";
import type { MappingRow, RecipeChoice } from "@/lib/sales/queries";
import { formatMoney } from "@/lib/money";

export function MappingTable({
  rows,
  recipes,
  canEdit,
}: {
  rows: MappingRow[];
  recipes: RecipeChoice[];
  canEdit: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = rows.filter((r) => !r.complete);
  const shown = (showAll ? rows : open).toSorted(
    (a, b) => Number(a.complete) - Number(b.complete) || b.unitsSold - a.unitsSold,
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-3">
        <div>
          <h2 className="font-semibold text-stone-900">Match menu items to recipes</h2>
          <p className="text-sm text-stone-500">
            {open.length
              ? `${open.length} POS item${open.length > 1 ? "s need" : " needs"} a recipe and size, or "Not a recipe".`
              : "Every POS item is matched. Sales now count against ingredient stock."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && open.length > 0 && (
            <Button
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await autoMatchUnmapped();
                  setMessage(res.ok ? `Matched ${res.data.matched} by name.` : res.error);
                })
              }
            >
              <Wand2 className="size-4" /> Match by name
            </Button>
          )}
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4 accent-brand-700" />
            Show all ({rows.length})
          </label>
        </div>
      </div>
      {message && <p className="border-b border-stone-100 bg-stone-50 px-5 py-2 text-sm text-stone-700">{message}</p>}
      {shown.length === 0 ? (
        <p className="px-5 py-6 text-sm text-stone-500">
          {rows.length ? "Nothing left to match." : "Import sales to see your POS items here."}
        </p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {shown.map((r) => (
            <MappingRowView key={r.id} row={r} recipes={recipes} canEdit={canEdit} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function MappingRowView({ row, recipes, canEdit }: { row: MappingRow; recipes: RecipeChoice[]; canEdit: boolean }) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const recipe = recipes.find((r) => r.id === row.recipeId);

  function save(patch: { recipeId?: string | null; variantId?: string | null; ignored?: boolean }) {
    setSaved(false);
    setError(null);
    const recipeId = patch.recipeId !== undefined ? patch.recipeId : row.recipeId;
    const next = recipes.find((r) => r.id === recipeId);
    let variantId = patch.variantId !== undefined ? patch.variantId : row.variantId;
    if (patch.recipeId !== undefined) variantId = next?.variants.length === 1 ? next.variants[0].id : null;
    startTransition(async () => {
      const res = await saveMapping({ id: row.id, recipeId, variantId, ignored: patch.ignored ?? false });
      if (res.ok) setSaved(true);
      else setError(res.error);
    });
  }

  return (
    <li className={cn("flex flex-wrap items-center gap-3 px-5 py-3", row.complete && "bg-stone-50/40")}>
      <div className="min-w-48 flex-1">
        <p className="font-medium text-stone-900">
          {row.posItem}
          {row.posVariant && <span className="font-normal text-stone-500"> · {row.posVariant}</span>}
        </p>
        <p className="text-xs text-stone-500">
          {Math.round(row.unitsSold)} sold · {formatMoney(row.netSales)}
        </p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      {row.ignored ? (
        <Badge>Not a recipe</Badge>
      ) : (
        <>
          <select
            aria-label={`Recipe for ${row.posItem}`}
            disabled={!canEdit || pending}
            value={row.recipeId ?? ""}
            onChange={(e) => save({ recipeId: e.target.value || null })}
            className={cn(inputClass, "w-52!", !row.recipeId && "text-stone-400")}
          >
            <option value="">Choose recipe…</option>
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {recipe && recipe.variants.length > 1 && (
            <select
              aria-label={`Size for ${row.posItem}`}
              disabled={!canEdit || pending}
              value={row.variantId ?? ""}
              onChange={(e) => save({ variantId: e.target.value || null })}
              className={cn(inputClass, "w-36!", !row.variantId && "text-amber-700 ring-amber-300")}
            >
              <option value="">Which size?</option>
              {recipe.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          )}
        </>
      )}
      {canEdit && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => save({ ignored: !row.ignored, recipeId: null })}>
          {row.ignored ? "It's a recipe" : "Not a recipe"}
        </Button>
      )}
      <span className="w-5">{saved && <Check className="size-4 text-emerald-600" aria-label="Saved" />}</span>
    </li>
  );
}
