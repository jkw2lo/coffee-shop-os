"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import type { T } from "@/i18n/translate";
import { InfoTip } from "@/components/info-tip";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ITEM_CATEGORIES, RECIPE_TYPES, type ItemCategory, type RecipeType } from "@/db/schema";
import {
  Button,
  buttonClass,
  Card,
  cn,
  Field,
  inputClass,
} from "@/components/ui";
import { createItem, saveRecipe } from "@/lib/recipes/actions";
import {
  ALLERGENS,
  COMMON_UNITS,
  DRINK_SIZE_PRESETS,
  ITEM_CATEGORY_LABELS,
  RECIPE_TYPE_LABELS,
} from "@/lib/recipes/constants";
import type { ItemOption, RecipeDetail, RecipeOption } from "@/lib/recipes/types";
import type { RecipeInput } from "@/lib/recipes/validation";
import { PhotoField } from "@/components/photo-field";

type Row = {
  id: string;
  /** "item:<id>" | "recipe:<id>" | "" */
  ref: string;
  unit: string;
  note: string;
  amounts: Record<string, string>;
};

type State = {
  name: string;
  type: RecipeType;
  category: string;
  description: string;
  yieldQty: string;
  yieldUnit: string;
  prepMinutes: string;
  notes: string;
  status: "active" | "draft";
  changeNote: string;
  notify: boolean;
  /** price is the raw text of the menu price input. */
  variants: { id: string; name: string; price: string }[];
  rows: Row[];
  steps: { id: string; text: string; photo: string | null }[];
};

const uid = () => crypto.randomUUID();

function emptyRow(): Row {
  return { id: uid(), ref: "", unit: "", note: "", amounts: {} };
}

function initialState(recipe?: RecipeDetail): State {
  if (!recipe) {
    return {
      name: "",
      type: "drink",
      category: "",
      description: "",
      yieldQty: "",
      yieldUnit: "",
      prepMinutes: "",
      notes: "",
      status: "active",
      changeNote: "",
      notify: false,
      variants: [{ id: uid(), name: "Standard", price: "" }],
      rows: [emptyRow()],
      steps: [{ id: uid(), text: "", photo: null }],
    };
  }
  return {
    name: recipe.name,
    type: recipe.type,
    category: recipe.category,
    description: recipe.description,
    yieldQty: recipe.yieldQty?.toString() ?? "",
    yieldUnit: recipe.yieldUnit ?? "",
    prepMinutes: recipe.prepMinutes?.toString() ?? "",
    notes: recipe.notes,
    status: recipe.status === "draft" ? "draft" : "active",
    changeNote: "",
    notify: true,
    variants: recipe.variants.map((v) => ({
      id: v.id,
      name: v.name,
      price: v.price === null ? "" : v.price.toFixed(2),
    })),
    rows: recipe.components.map((c) => ({
      id: c.id,
      ref: `${c.kind}:${c.refId}`,
      unit: c.unit,
      note: c.note,
      amounts: Object.fromEntries(
        Object.entries(c.amounts).map(([k, v]) => [k, String(v)]),
      ),
    })),
    steps: recipe.steps.length ? recipe.steps : [{ id: uid(), text: "", photo: null }],
  };
}

function parseNum(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

function toInput(s: State, t: T, id?: string): RecipeInput | string {
  const yieldQty = parseNum(s.yieldQty);
  const prep = parseNum(s.prepMinutes);
  if (Number.isNaN(yieldQty)) return t("Yield must be a number.");
  if (Number.isNaN(prep)) return t("Prep time must be a number of minutes.");

  const variants: RecipeInput["variants"] = [];
  for (const v of s.variants) {
    const price = parseNum(v.price.replace(/^\$/, ""));
    if (Number.isNaN(price) || (price !== null && price < 0)) {
      return t("The price for {size} must be a dollar amount.", { size: v.name || t("a size") });
    }
    variants.push({ id: v.id, name: v.name, price });
  }

  const rows = s.rows.filter((r) => r.ref || r.note || Object.values(r.amounts).some(Boolean));
  const components: RecipeInput["components"] = [];
  for (const [i, r] of rows.entries()) {
    if (!r.ref) return t("Row {n}: pick an ingredient or sub-recipe.", { n: i + 1 });
    const [kind, refId] = r.ref.split(":");
    const amounts: Record<string, number> = {};
    for (const v of s.variants) {
      const n = parseNum(r.amounts[v.id] ?? "");
      if (n === null) continue;
      if (Number.isNaN(n) || n < 0) return t("Row {n}: amounts must be numbers.", { n: i + 1 });
      amounts[v.id] = n;
    }
    components.push({
      id: r.id,
      itemId: kind === "item" ? refId : null,
      subRecipeId: kind === "recipe" ? refId : null,
      unit: r.unit.trim(),
      note: r.note.trim(),
      amounts,
    });
  }

  return {
    id,
    name: s.name,
    type: s.type,
    category: s.category,
    description: s.description,
    yieldQty,
    yieldUnit: s.yieldUnit.trim() || null,
    prepMinutes: prep === null ? null : Math.round(prep),
    notes: s.notes,
    status: s.status,
    changeNote: s.changeNote,
    notify: s.notify,
    variants,
    components,
    steps: s.steps.filter((st) => st.text.trim()),
  };
}

function move<T>(list: T[], index: number, delta: number): T[] {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export function RecipeEditor({
  recipe,
  items: initialItems,
  recipeOptions,
  categories,
}: {
  recipe?: RecipeDetail;
  items: ItemOption[];
  recipeOptions: RecipeOption[];
  categories: string[];
}) {
  const t = useT();
  const router = useRouter();
  const [state, setState] = useState<State>(() => initialState(recipe));
  const [items, setItems] = useState(initialItems);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [newItemFor, setNewItemFor] = useState<string | null>(null);
  const [newSize, setNewSize] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update(patch: Partial<State> | ((s: State) => Partial<State>)) {
    setDirty(true);
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }

  function updateRow(id: string, patch: Partial<Row>) {
    update((s) => ({ rows: s.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }

  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const recipeById = useMemo(
    () => new Map(recipeOptions.map((r) => [r.id, r])),
    [recipeOptions],
  );
  const subRecipeChoices = recipeOptions.filter((r) => r.id !== recipe?.id);
  const singleDefault =
    state.variants.length === 1 && state.variants[0].name === "Standard";

  function defaultUnitFor(ref: string): string {
    const [kind, id] = ref.split(":");
    if (kind === "item") return itemById.get(id)?.unit ?? "";
    if (kind === "recipe") return recipeById.get(id)?.yieldUnit ?? "batch";
    return "";
  }

  function onPick(row: Row, ref: string) {
    if (ref === "__new") {
      setNewItemFor(row.id);
      return;
    }
    const prevDefault = defaultUnitFor(row.ref);
    const unit = !row.unit || row.unit === prevDefault ? defaultUnitFor(ref) : row.unit;
    updateRow(row.id, { ref, unit });
  }

  function addSize(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    update((s) => {
      // Replace the placeholder "Standard" size when adding the first real one.
      if (s.variants.length === 1 && s.variants[0].name === "Standard") {
        return { variants: [{ ...s.variants[0], name: trimmed }] };
      }
      if (s.variants.some((v) => v.name.toLowerCase() === trimmed.toLowerCase())) return {};
      return { variants: [...s.variants, { id: uid(), name: trimmed, price: "" }] };
    });
    setNewSize("");
  }

  function removeSize(id: string) {
    update((s) => ({
      variants: s.variants.filter((v) => v.id !== id),
      rows: s.rows.map((r) => ({
        ...r,
        amounts: Object.fromEntries(
          Object.entries(r.amounts).filter(([variantId]) => variantId !== id),
        ),
      })),
    }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const input = toInput(state, t, recipe?.id);
    if (typeof input === "string") {
      setError(input);
      return;
    }
    startTransition(async () => {
      const res = await saveRecipe(input);
      if (res.ok) {
        setDirty(false);
        router.push(`/recipes/${res.data.id}`);
      } else {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
      }
    });
  }

  const showYield = state.type !== "drink" || state.yieldQty !== "";

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-24">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <Tr text={error} />
        </p>
      )}

      {/* Basics */}
      <Card className="p-5">
        <h2 className="mb-4 font-semibold text-stone-900"><Tr text={"Basics"} /></h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Name")} error={fieldErrors.name} className="sm:col-span-2">
            <input
              className={inputClass}
              value={state.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder={t("e.g. Honey oat latte")}
              autoFocus={!recipe}
              required
            />
          </Field>
          <div className="sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-stone-700"><Tr text={"Type"} /></span>
            <div className="inline-flex rounded-lg bg-stone-100 p-1">
              {RECIPE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => update({ type: t })}
                  aria-pressed={state.type === t}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium",
                    state.type === t
                      ? "bg-white text-stone-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900",
                  )}
                >
                  <Tr text={RECIPE_TYPE_LABELS[t]} />
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-stone-500"><Tr text={"Batch recipes (syrups, cold brew, sauces) can be used inside other recipes."} /></p>
          </div>
          <Field label={t("Category")} hint={t("Groups recipes on the menu, e.g. Espresso, Pastry")}>
            <input
              className={inputClass}
              value={state.category}
              onChange={(e) => update({ category: e.target.value })}
              list="recipe-categories"
              placeholder={t("e.g. Espresso")}
            />
            <datalist id="recipe-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label={t("Status")}>
            <select
              className={inputClass}
              value={state.status}
              onChange={(e) => update({ status: e.target.value as State["status"] })}
            >
              <option value="active">{t("Published: visible to staff")}</option>
              <option value="draft">{t("Draft: still testing")}</option>
            </select>
          </Field>
          <Field label={t("Description")} className="sm:col-span-2">
            <textarea
              className={cn(inputClass, "min-h-16")}
              value={state.description}
              onChange={(e) => update({ description: e.target.value })}
              placeholder={t("One line staff and customers can read")}
              rows={2}
            />
          </Field>
          {showYield ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Field label={t("Yield")} error={fieldErrors.yieldQty}>
                  <input
                    className={inputClass}
                    inputMode="decimal"
                    value={state.yieldQty}
                    onChange={(e) => update({ yieldQty: e.target.value })}
                    placeholder={t("e.g. 1.6")}
                  />
                </Field>
                <Field label={t("Unit")}>
                  <input
                    className={inputClass}
                    value={state.yieldUnit}
                    onChange={(e) => update({ yieldUnit: e.target.value })}
                    list="units"
                    placeholder={t("L, each")}
                  />
                </Field>
              </div>
              <Field label={t("Hands-on time (minutes)")}>
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={state.prepMinutes}
                  onChange={(e) => update({ prepMinutes: e.target.value })}
                  placeholder={t("e.g. 20")}
                />
              </Field>
            </>
          ) : (
            <button
              type="button"
              onClick={() => update({ yieldQty: "1", yieldUnit: "drink" })}
              className="justify-self-start text-sm font-medium text-brand-700 hover:text-brand-900"
            ><Tr text={"+ Add yield and prep time"} /></button>
          )}
        </div>
      </Card>

      {/* Sizes */}
      <Card className="p-5">
        <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Sizes & menu prices"} />{" "}<InfoTip id="recipe.sizes" /></h2>
        <p className="mb-4 text-sm text-stone-500"><Tr text={"Each size gets its own amounts below. Leave as one size if it's always made the same way. Menu prices are optional and used to show margins."} /></p>
        <div className="flex flex-wrap items-center gap-2">
          {state.variants.map((v, i) => (
            <div
              key={v.id}
              className="flex items-center rounded-lg bg-stone-100 ring-1 ring-stone-200 focus-within:ring-brand-500"
            >
              <input
                aria-label={t("Size {n} name", { n: i + 1 })}
                value={v.name}
                onChange={(e) =>
                  update((s) => ({
                    variants: s.variants.map((x) =>
                      x.id === v.id ? { ...x, name: e.target.value } : x,
                    ),
                  }))
                }
                className="w-28 bg-transparent px-2.5 py-1.5 text-sm font-medium text-stone-800 focus:outline-none"
              />
              <span className="text-sm text-stone-400">$</span>
              <input
                aria-label={t("{size} menu price", { size: v.name || t("Size {n}", { n: i + 1 }) })}
                value={v.price}
                inputMode="decimal"
                placeholder={t("price")}
                onChange={(e) =>
                  update((s) => ({
                    variants: s.variants.map((x) =>
                      x.id === v.id ? { ...x, price: e.target.value } : x,
                    ),
                  }))
                }
                className="w-16 bg-transparent py-1.5 pr-2 pl-0.5 text-sm text-stone-800 tabular-nums placeholder:text-stone-400 focus:outline-none"
              />
              {state.variants.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSize(v.id)}
                  aria-label={t("Remove {name}", { name: v.name })}
                  className="mr-1 rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          ))}
          <div className="flex items-center gap-1">
            <input
              value={newSize}
              onChange={(e) => setNewSize(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSize(newSize);
                }
              }}
              placeholder={t("Add a size")}
              aria-label={t("New size name")}
              className={cn(inputClass, "h-9 w-32!")}
            />
            <Button size="sm" onClick={() => addSize(newSize)} disabled={!newSize.trim()}><Tr text={"Add"} /></Button>
          </div>
        </div>
        {state.type === "drink" && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-stone-500"><Tr text={"Quick add:"} /></span>
            {DRINK_SIZE_PRESETS.filter(
              (p) => !state.variants.some((v) => v.name === p),
            ).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => addSize(p)}
                className="rounded-md border border-dashed border-stone-300 px-2 py-0.5 text-xs text-stone-600 hover:border-brand-400 hover:text-brand-800"
              >
                + {p}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Ingredients */}
      <Card className="overflow-hidden">
        <div className="p-5 pb-3">
          <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Ingredients & packaging"} />{" "}<InfoTip id="recipe.subRecipe" /></h2>
          <p className="text-sm text-stone-500"><Tr text={"Leave an amount blank if that size doesn't use the item. Allergens are filled in from the items you pick."} /></p>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="border-y border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="px-3 py-2 font-medium"><Tr text={"Ingredient or sub-recipe"} /></th>
                <th className="px-2 py-2 font-medium"><Tr text={"Unit"} /></th>
                {state.variants.map((v) => (
                  <th key={v.id} className="px-2 py-2 font-medium whitespace-nowrap">
                    {singleDefault ? <Tr text={"Amount"} /> : v.name}
                  </th>
                ))}
                <th className="px-2 py-2 font-medium"><Tr text={"Note"} /></th>
                <th className="px-2 py-2">
                  <span className="sr-only"><Tr text={"Actions"} /></span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {state.rows.map((row, i) => (
                <tr key={row.id} className="align-top">
                  <td className="px-3 py-2">
                    <select
                      aria-label={t("Row {n} ingredient", { n: i + 1 })}
                      className={cn(inputClass, "w-56!", !row.ref && "text-stone-400")}
                      value={row.ref}
                      onChange={(e) => onPick(row, e.target.value)}
                    >
                      <option value="">{t("Choose…")}</option>
                      {ITEM_CATEGORIES.map((cat) => {
                        const opts = items.filter((it) => it.category === cat);
                        if (!opts.length) return null;
                        return (
                          <optgroup key={cat} label={t(ITEM_CATEGORY_LABELS[cat])}>
                            {opts.map((it) => (
                              <option key={it.id} value={`item:${it.id}`}>
                                {it.name}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                      {subRecipeChoices.length > 0 && (
                        <optgroup label={t("Sub-recipes")}>
                          {subRecipeChoices.map((r) => (
                            <option key={r.id} value={`recipe:${r.id}`}>
                              {r.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <option value="__new">{t("+ Add a new item…")}</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      aria-label={t("Row {n} unit", { n: i + 1 })}
                      className={cn(inputClass, "w-20!")}
                      value={row.unit}
                      onChange={(e) => updateRow(row.id, { unit: e.target.value })}
                      list="units"
                    />
                  </td>
                  {state.variants.map((v) => (
                    <td key={v.id} className="px-2 py-2">
                      <input
                        aria-label={t("Row {n} amount for {size}", { n: i + 1, size: v.name })}
                        className={cn(inputClass, "w-20! text-right tabular-nums")}
                        inputMode="decimal"
                        value={row.amounts[v.id] ?? ""}
                        onChange={(e) =>
                          updateRow(row.id, {
                            amounts: { ...row.amounts, [v.id]: e.target.value },
                          })
                        }
                        placeholder="—"
                      />
                    </td>
                  ))}
                  <td className="px-2 py-2">
                    <input
                      aria-label={t("Row {n} note", { n: i + 1 })}
                      className={cn(inputClass, "min-w-40 w-56!")}
                      value={row.note}
                      onChange={(e) => updateRow(row.id, { note: e.target.value })}
                      placeholder={t("optional")}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <RowActions
                      label={t("row {n}", { n: i + 1 })}
                      onUp={i > 0 ? () => update((s) => ({ rows: move(s.rows, i, -1) })) : undefined}
                      onDown={
                        i < state.rows.length - 1
                          ? () => update((s) => ({ rows: move(s.rows, i, 1) }))
                          : undefined
                      }
                      onRemove={() =>
                        update((s) => ({
                          rows: s.rows.length > 1 ? s.rows.filter((r) => r.id !== row.id) : [emptyRow()],
                        }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update((s) => ({ rows: [...s.rows, emptyRow()] }))}
          >
            <Plus className="size-4" />{" "}<Tr text={"Add row"} /></Button>
        </div>
        <datalist id="units">
          {COMMON_UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </Card>

      {/* Steps */}
      <Card className="p-5">
        <h2 className="mb-4 font-semibold text-stone-900"><Tr text={"Steps"} /></h2>
        <ol className="space-y-3">
          {state.steps.map((step, i) => (
            <li key={step.id} className="flex items-start gap-3">
              <span className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                {i + 1}
              </span>
              <div className="flex-1 space-y-2">
                <textarea
                  aria-label={t("Step {n}", { n: i + 1 })}
                  className={cn(inputClass, "min-h-11")}
                  rows={1}
                  value={step.text}
                  onChange={(e) =>
                    update((s) => ({
                      steps: s.steps.map((x) =>
                        x.id === step.id ? { ...x, text: e.target.value } : x,
                      ),
                    }))
                  }
                  placeholder={i === 0 ? t("e.g. Pull a double shot into the cup") : ""}
                />
                <PhotoField
                  label={t("Step {n} photo", { n: i + 1 })}
                  value={step.photo}
                  onChange={(photo) =>
                    update((s) => ({
                      steps: s.steps.map((x) => (x.id === step.id ? { ...x, photo } : x)),
                    }))
                  }
                />
              </div>
              <RowActions
                label={t("step {n}", { n: i + 1 })}
                onUp={i > 0 ? () => update((s) => ({ steps: move(s.steps, i, -1) })) : undefined}
                onDown={
                  i < state.steps.length - 1
                    ? () => update((s) => ({ steps: move(s.steps, i, 1) }))
                    : undefined
                }
                onRemove={() =>
                  update((s) => ({
                    steps:
                      s.steps.length > 1
                        ? s.steps.filter((x) => x.id !== step.id)
                        : [{ id: uid(), text: "", photo: null }],
                  }))
                }
              />
            </li>
          ))}
        </ol>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3"
          onClick={() => update((s) => ({ steps: [...s.steps, { id: uid(), text: "", photo: null }] }))}
        >
          <Plus className="size-4" />{" "}<Tr text={"Add step"} /></Button>
      </Card>

      {/* Notes */}
      <Card className="p-5">
        <Field
          label={t("Standards & tips")}
          hint={t("Temperatures, quality checks, substitutions, shelf life")}
        >
          <textarea
            className={cn(inputClass, "min-h-20")}
            value={state.notes}
            onChange={(e) => update({ notes: e.target.value })}
            rows={3}
            placeholder={t("e.g. Steam milk to 140–150°F. Sub any alt milk 1:1.")}
          />
        </Field>
      </Card>

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center lg:px-6">
          {recipe && (
            <input
              aria-label={t("What changed")}
              className={cn(inputClass, "sm:max-w-md")}
              value={state.changeNote}
              onChange={(e) => update({ changeNote: e.target.value })}
              placeholder={t("What changed? e.g. Cut vanilla to 2 pumps in 12 oz")}
              maxLength={300}
            />
          )}
          {recipe && (
            <label className="flex shrink-0 items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={state.notify}
                onChange={(e) => update({ notify: e.target.checked })}
                className="size-4 accent-brand-700"
              /><Tr text={"Ask the team to read this change"} /></label>
          )}
          <div className="flex gap-2 sm:ml-auto">
            <Link
              href={recipe ? `/recipes/${recipe.id}` : "/recipes"}
              className={buttonClass("ghost")}
            ><Tr text={"Cancel"} /></Link>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Tr text={"Saving…"} /> : recipe ? <Tr text={"Save changes"} /> : <Tr text={"Create recipe"} />}
            </Button>
          </div>
        </div>
      </div>

      {newItemFor && (
        <NewItemDialog
          onClose={() => setNewItemFor(null)}
          onCreated={(item) => {
            setItems((list) =>
              [...list, item].sort((a, b) => a.name.localeCompare(b.name)),
            );
            updateRow(newItemFor, { ref: `item:${item.id}`, unit: item.unit });
            setNewItemFor(null);
          }}
        />
      )}
    </form>
  );
}

function RowActions({
  label,
  onUp,
  onDown,
  onRemove,
}: {
  label: string;
  onUp?: () => void;
  onDown?: () => void;
  onRemove: () => void;
}) {
  const t = useT();
  const btn =
    "rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex shrink-0 items-center pt-1">
      <button type="button" className={btn} onClick={onUp} disabled={!onUp} aria-label={t("Move {label} up", { label })}>
        <ArrowUp className="size-4" />
      </button>
      <button type="button" className={btn} onClick={onDown} disabled={!onDown} aria-label={t("Move {label} down", { label })}>
        <ArrowDown className="size-4" />
      </button>
      <button
        type="button"
        className={cn(btn, "hover:text-red-600")}
        onClick={onRemove}
        aria-label={t("Remove {label}", { label })}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

function NewItemDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (item: ItemOption) => void;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("ingredient");
  const [unit, setUnit] = useState("g");
  const [allergens, setAllergens] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await createItem({ name, category, unit, allergens });
      if (res.ok) onCreated(res.data);
      else setError(res.error);
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/40 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-item-title"
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="new-item-title" className="text-lg font-semibold"><Tr text={"New item"} /></h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close")}
            className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-4">
          <Field label={t("Name")}>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("e.g. Honey")}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Type")}>
              <select
                className={inputClass}
                value={category}
                onChange={(e) => {
                  const c = e.target.value as ItemCategory;
                  setCategory(c);
                  if (c !== "ingredient" && unit === "g") setUnit("each");
                }}
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(ITEM_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Measured in")}>
              <input
                className={inputClass}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                list="units"
              />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700"><Tr text={"Contains allergens"} /></legend>
            <div className="flex flex-wrap gap-1.5">
              {ALLERGENS.map((a) => {
                const on = allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setAllergens((list) =>
                        on ? list.filter((x) => x !== a) : [...list, a],
                      )
                    }
                    className={cn(
                      "rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset",
                      on
                        ? "bg-red-50 text-red-700 ring-red-300"
                        : "bg-white text-stone-600 ring-stone-200 hover:bg-stone-50",
                    )}
                  >
                    <Tr text={a} />
                  </button>
                );
              })}
            </div>
          </fieldset>
          {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}><Tr text={"Cancel"} /></Button>
            <Button variant="primary" onClick={submit} disabled={pending || !name.trim()}>
              {pending ? <Tr text={"Adding…"} /> : <Tr text={"Add item"} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
