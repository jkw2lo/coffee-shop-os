"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, cn } from "@/components/ui";
import { saveFeatures } from "@/lib/feature-actions";
import { FEATURE_IDS, FEATURES, MODE_IDS, MODES, modeOf, type FeatureId } from "@/lib/features";

/** Pick a mode, then fine-tune individual features. */
export function FeaturePicker({
  initial,
  chosen,
  compact = false,
}: {
  initial: FeatureId[];
  chosen: boolean;
  compact?: boolean;
}) {
  const [enabled, setEnabled] = useState<FeatureId[]>(initial);
  const [dirty, setDirty] = useState(!chosen);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAll, setShowAll] = useState(!compact);
  const [pending, startTransition] = useTransition();
  const mode = modeOf(enabled);

  const choose = (next: FeatureId[]) => {
    setEnabled(FEATURE_IDS.filter((f) => next.includes(f)));
    setDirty(true);
    setStatus(null);
  };

  function save() {
    startTransition(async () => {
      const res = await saveFeatures(enabled);
      if (res.ok) {
        setDirty(false);
        setStatus({ ok: true, text: "Saved. Menus now show only what you picked." });
      } else setStatus({ ok: false, text: res.error });
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {MODE_IDS.map((id) => {
          const m = MODES[id];
          const on = mode === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => choose(m.features)}
              className={cn(
                "flex flex-col rounded-xl bg-white p-4 text-left ring-1 transition-shadow",
                on ? "ring-2 ring-brand-700 shadow-sm" : "ring-stone-200 hover:ring-brand-300",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-lg font-semibold text-stone-900">{m.label}</span>
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full ring-1",
                    on ? "bg-brand-800 text-white ring-brand-800" : "ring-stone-300",
                  )}
                >
                  {on && <Check className="size-3.5" />}
                </span>
              </span>
              <span className="text-sm font-medium text-brand-800">{m.tagline}</span>
              <span className="mt-2 text-sm text-stone-600">{m.forWho}</span>
              <ul className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
                <li className="flex items-center gap-2 text-stone-700">
                  <Check className="size-3.5 text-emerald-600" /> Recipes & bar mode
                </li>
                {FEATURE_IDS.map((f) => {
                  const inc = m.features.includes(f);
                  return (
                    <li key={f} className={cn("flex items-center gap-2", inc ? "text-stone-700" : "text-stone-300")}>
                      {inc ? <Check className="size-3.5 text-emerald-600" /> : <span className="size-3.5" />}
                      {FEATURES[f].label}
                    </li>
                  );
                })}
              </ul>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-white ring-1 ring-stone-200">
        <button
          type="button"
          className="flex w-full items-center justify-between px-4 py-3 text-left"
          aria-expanded={showAll}
          onClick={() => setShowAll((s) => !s)}
        >
          <span>
            <span className="font-semibold text-stone-900">Fine-tune</span>
            <span className="ml-2 text-sm text-stone-500">Switch single features on or off</span>
          </span>
          {mode === "custom" && <Badge tone="brand">Custom</Badge>}
        </button>
        {showAll && (
          <ul className="divide-y divide-stone-100 border-t border-stone-100">
            {FEATURE_IDS.map((f) => {
              const on = enabled.includes(f);
              return (
                <li key={f}>
                  <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
                    <span className="relative mt-0.5 inline-flex shrink-0">
                      <input
                        type="checkbox"
                        role="switch"
                        className="peer sr-only"
                        checked={on}
                        onChange={() => choose(on ? enabled.filter((x) => x !== f) : [...enabled, f])}
                      />
                      <span className="h-6 w-10 rounded-full bg-stone-300 transition-colors peer-checked:bg-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2" />
                      <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium text-stone-900">{FEATURES[f].label}</span>
                      <span className="block text-sm text-stone-600">{FEATURES[f].description}</span>
                      <span className="block text-xs text-stone-400">{FEATURES[f].where}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className="mr-auto text-sm text-stone-500">
          Turning a feature off only hides it. Nothing is deleted, and you can switch it back on any time.
        </p>
        {status && (
          <p className={cn("flex items-center gap-1 text-sm", status.ok ? "text-emerald-700" : "text-red-600")}>
            {status.ok && <Check className="size-4" />} {status.text}
          </p>
        )}
        <Button variant="primary" disabled={pending || !dirty} onClick={save}>
          {pending ? "Saving…" : chosen || !dirty ? "Save" : `Use ${mode === "custom" ? "this setup" : MODES[mode].label}`}
        </Button>
      </div>
    </div>
  );
}
