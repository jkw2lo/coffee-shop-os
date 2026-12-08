"use client";

import { Tr } from "@/components/tr";
import { cn } from "@/components/ui";
import { ALLERGENS } from "@/core/recipes/constants";

export function AllergenPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ALLERGENS.map((a) => {
        const on = value.includes(a);
        return (
          <button
            key={a}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== a) : [...value, a])}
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
  );
}
