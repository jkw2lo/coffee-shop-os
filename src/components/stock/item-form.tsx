"use client";

import { InfoTip } from "@/components/info-tip";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ITEM_CATEGORIES, type ItemCategory } from "@/db/schema";
import { AllergenPicker } from "@/components/allergen-picker";
import { Button, cn, Field, inputClass } from "@/components/ui";
import { COMMON_UNITS, ITEM_CATEGORY_LABELS } from "@/core/recipes/constants";
import { saveItem } from "@/lib/stock/actions";
import type { ItemFormInput } from "@/core/stock/validation";

export type ItemFormValues = {
  id?: string;
  name: string;
  category: ItemCategory;
  unit: string;
  allergens: string[];
  notes: string;
  costExempt: boolean;
};

export function ItemForm({
  initial,
  onCancel,
  onSaved,
}: {
  initial?: ItemFormValues;
  onCancel?: () => void;
  onSaved?: (id: string) => void;
}) {
  const t = useT();
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
  const router = useRouter();
  const [v, setV] = useState<ItemFormValues>(
    initial ?? {
        name: "",
        category: "ingredient",
        unit: "g",
        allergens: [],
        notes: "",
        costExempt: false,
      },
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const res = await saveItem(v as ItemFormInput);
      if (!res.ok) {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      if (onSaved) onSaved(res.data.id);
      else {
        setDirty(false);
        router.push(`/stock/items/${res.data.id}`);
      }
    });
  }

  return (
    <form onInput={() => setDirty(true)} onClickCapture={(e) => (e.target as HTMLElement).closest("button[type=button]") && setDirty(true)} onSubmit={submit} className="space-y-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <Tr text={error} />
        </p>
      )}
      <Field label={t("Name")} error={fieldErrors.name}>
        <input
          className={inputClass}
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
          placeholder={t("e.g. Oat milk")}
          autoFocus={!initial}
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Type")} info={<InfoTip id="item.type" />}>
          <select
            className={inputClass}
            value={v.category}
            onChange={(e) => {
              const category = e.target.value as ItemCategory;
              setV({
                ...v,
                category,
                unit: category !== "ingredient" && v.unit === "g" ? "each" : v.unit,
              });
            }}
          >
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(ITEM_CATEGORY_LABELS[c])}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={t("Measured in")}
          hint={t("The unit recipes and counts use. Weights in g, liquids in ml.")}
          error={fieldErrors.unit}
        >
          <input
            className={inputClass}
            value={v.unit}
            onChange={(e) => setV({ ...v, unit: e.target.value })}
            list="item-units"
          />
          <datalist id="item-units">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-stone-700"><Tr text={"Contains allergens"} /></legend>
        <AllergenPicker value={v.allergens} onChange={(allergens) => setV({ ...v, allergens })} />
      </fieldset>
      <Field label={t("Notes")} hint={t("Storage, shelf life, substitutes")}>
        <textarea
          className={cn(inputClass, "min-h-16")}
          rows={2}
          value={v.notes}
          onChange={(e) => setV({ ...v, notes: e.target.value })}
        />
      </Field>
      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={v.costExempt}
          onChange={(e) => setV({ ...v, costExempt: e.target.checked })}
          className="mt-0.5 size-4 accent-brand-700"
        />
        <span><Tr text={"Don't cost this item"} /><span className="block text-xs text-stone-500"><Tr text={"For things you don't buy per unit, like tap water or ice from your own machine. Recipes count it as free."} /></span>
        </span>
      </label>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}><Tr text={"Cancel"} /></Button>
        )}
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? <Tr text={"Saving…"} /> : initial ? <Tr text={"Save item"} /> : <Tr text={"Create item"} />}
        </Button>
      </div>
    </form>
  );
}
