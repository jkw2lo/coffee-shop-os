"use client";

import type { ReactNode } from "react";
import { cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { BrandColors, ColorRole } from "@/core/brand/kit";

export function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  max,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  max?: number;
  multiline?: boolean;
}) {
  return (
    <Row label={label} hint={hint}>
      {multiline ? (
        <textarea
          className={cn(inputClass, "h-24 py-2")}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={inputClass}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Row>
  );
}

/** A row of pill buttons for picking one option. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const t = useT();
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset",
              value === o.value ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50",
            )}
          >
            {t(o.label)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-stone-700">
      <input type="checkbox" className="size-4 accent-brand-800" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const ROLE_NAMES: Record<string, string> = {
  primary: "Main",
  secondary: "Second",
  accent: "Accent",
  ink: "Text",
  paper: "Paper",
  white: "White",
  kraft: "Kraft",
};
const FIXED: Record<string, string> = { white: "#ffffff", kraft: "#c9a27e" };

/** Swatches for the kit's colours (and optional extras like kraft paper). */
export function ColorPick<T extends string>({
  label,
  value,
  options,
  colors,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  colors: BrandColors;
  onChange: (v: T) => void;
}) {
  const t = useT();
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const hex = FIXED[o] ?? colors[o as ColorRole];
          return (
            <button
              key={o}
              type="button"
              aria-pressed={value === o}
              onClick={() => onChange(o)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg py-1 pr-2.5 pl-1 text-sm ring-1 ring-inset",
                value === o ? "ring-2 ring-brand-700" : "ring-stone-300 hover:bg-stone-50",
              )}
            >
              <span className="size-6 rounded-md ring-1 ring-black/10" style={{ background: hex }} />
              {t(ROLE_NAMES[o] ?? o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
