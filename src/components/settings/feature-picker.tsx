"use client";

import { Tr } from "@/components/tr";
import { Check, Sprout } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { saveFeatures, startGradual } from "@/lib/feature-actions";
import { FEATURE_IDS, FEATURES, GRADUAL_PATH, MODE_IDS, MODES, modeOf, type FeatureId } from "@/core/features";

function Tick({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full ring-1",
        on ? "bg-brand-800 text-white ring-brand-800" : "ring-stone-300",
      )}
    >
      {on && <Check className="size-3.5" />}
    </span>
  );
}

/** Pick a mode (or step by step), then fine-tune individual features. */
export function FeaturePicker({
  initial,
  chosen,
  initialGradual = false,
  compact = false,
}: {
  initial: FeatureId[];
  chosen: boolean;
  initialGradual?: boolean;
  compact?: boolean;
}) {
  const t = useT();
  const [enabled, setEnabled] = useState<FeatureId[]>(initial);
  const [gradual, setGradual] = useState(initialGradual);
  const [dirty, setDirty] = useState(!chosen);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAll, setShowAll] = useState(!compact);
  const [pending, startTransition] = useTransition();
  const mode = gradual ? "gradual" : modeOf(enabled);

  const choose = (next: FeatureId[], nextGradual = gradual) => {
    setEnabled(FEATURE_IDS.filter((f) => next.includes(f)));
    setGradual(nextGradual);
    setDirty(true);
    setStatus(null);
  };

  function save() {
    startTransition(async () => {
      const res =
        gradual && !initialGradual ? await startGradual() : await saveFeatures(enabled, { gradual });
      if (res.ok) {
        setDirty(false);
        setStatus({ ok: true, text: t("Saved. Menus now show only what you picked.") });
      } else setStatus({ ok: false, text: t(res.error) });
    });
  }

  const cardClass = (on: boolean) =>
    cn(
      "flex flex-col rounded-xl bg-white p-4 text-left ring-1 transition-shadow",
      on ? "ring-2 ring-brand-700 shadow-sm" : "ring-stone-200 hover:ring-brand-300",
    );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {MODE_IDS.map((id) => {
          const m = MODES[id];
          const on = mode === id;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => choose(m.features, false)} className={cardClass(on)}>
              <span className="flex items-center justify-between gap-2">
                <span className="text-lg font-semibold text-stone-900">{t(m.label)}</span>
                <Tick on={on} />
              </span>
              <span className="text-sm font-medium text-brand-800">{t(m.tagline)}</span>
              <span className="mt-2 text-sm text-stone-600">{t(m.forWho)}</span>
              <ul className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
                <li className="flex items-center gap-2 text-stone-700">
                  <Check className="size-3.5 text-emerald-600" /> {t("Recipes & bar mode")}
                </li>
                {FEATURE_IDS.map((f) => {
                  const inc = m.features.includes(f);
                  return (
                    <li key={f} className={cn("flex items-center gap-2", inc ? "text-stone-700" : "text-stone-300")}>
                      {inc ? <Check className="size-3.5 text-emerald-600" /> : <span className="size-3.5" />}
                      {t(FEATURES[f].label)}
                    </li>
                  );
                })}
              </ul>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-pressed={mode === "gradual"}
        onClick={() => choose(gradual ? enabled : [], true)}
        className={cn(cardClass(mode === "gradual"), "w-full flex-row items-start gap-4")}
      >
        <Sprout className="mt-0.5 size-6 shrink-0 text-brand-700" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="text-lg font-semibold text-stone-900">{t("Step by step")}</span>
            <Tick on={mode === "gradual"} />
          </span>
          <span className="block text-sm font-medium text-brand-800">{t("Start small and grow into it")}</span>
          <span className="mt-1 block text-sm text-stone-600">
            {t("Begin with just recipes. As you get comfortable, Today suggests the next feature to try, and you decide when to turn it on.")}
          </span>
          <span className="mt-2 block text-xs text-stone-500">
            {t("Order: {list}", { list: GRADUAL_PATH.map((f) => t(FEATURES[f].label)).join(" → ") })}
          </span>
        </span>
      </button>

      <div className="rounded-xl bg-white ring-1 ring-stone-200">
        <button
          type="button"
          className="flex w-full items-center justify-between px-4 py-3 text-left"
          aria-expanded={showAll}
          onClick={() => setShowAll((s) => !s)}
        >
          <span>
            <span className="font-semibold text-stone-900">{t("Fine-tune")}</span>
            <span className="ml-2 text-sm text-stone-500">{t("Switch single features on or off")}</span>
          </span>
          {mode === "custom" && <Badge tone="brand">{t("Custom")}</Badge>}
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
                      <span className="block font-medium text-stone-900">{t(FEATURES[f].label)}</span>
                      <span className="block text-sm text-stone-600">{t(FEATURES[f].description)}</span>
                      <span className="block text-xs text-stone-400">{t(FEATURES[f].where)}</span>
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
          {t("Turning a feature off only hides it. Nothing is deleted, and you can switch it back on any time.")}
        </p>
        {status && (
          <p className={cn("flex items-center gap-1 text-sm", status.ok ? "text-emerald-700" : "text-red-600")}>
            {status.ok && <Check className="size-4" />} <Tr text={status.text} />
          </p>
        )}
        <Button variant="primary" disabled={pending || !dirty} onClick={save}>
          {pending ? t("Saving…") : t("Save")}
        </Button>
      </div>
    </div>
  );
}
