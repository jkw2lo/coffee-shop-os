"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { Mascot } from "@/components/mascot/mascot";
import { Button, Card, cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { THEME_INFO, THEMES, type Appearance, type ThemeId } from "@/core/appearance";
import { saveAppearance, saveMascot } from "@/lib/appearance-actions";
import {
  MASCOT_ACCESSORIES,
  MASCOT_COLORS,
  MASCOT_KINDS,
  MASCOT_LABELS,
  MASCOT_STYLE_LABELS,
  MASCOT_STYLES,
  type MascotMood,
  type MascotSettings,
} from "@/core/mascot";

/** Applies a look straight away, so the page previews it. */
function applyLook(a: Appearance) {
  const d = document.documentElement;
  if (a.theme === "espresso") d.removeAttribute("data-theme");
  else d.setAttribute("data-theme", a.theme);
  if (a.theme === "brand" && a.brandColor) d.style.setProperty("--theme-base", a.brandColor);
  else d.style.removeProperty("--theme-base");
  if (a.largeText) d.setAttribute("data-text", "lg");
  else d.removeAttribute("data-text");
}

export function ThemePicker({ initial, brandColor }: { initial: Appearance; brandColor: string | null }) {
  const t = useT();
  const [look, setLook] = useState<Appearance>(initial);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const choose = (next: Appearance) => {
    setLook(next);
    setSaved(false);
    applyLook(next);
    startTransition(async () => {
      await saveAppearance(next);
      setSaved(true);
    });
  };
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-stone-900">{t("Your colours")}</h2>
      <p className="mb-4 text-sm text-stone-500">{t("Just for you, on every device you sign in to.")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {THEMES.filter((id) => id !== "brand" || brandColor).map((id: ThemeId) => {
          const swatch = id === "brand" ? brandColor! : THEME_INFO[id].swatch;
          const on = look.theme === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => choose({ ...look, theme: id, brandColor: id === "brand" ? brandColor! : undefined })}
              className={cn(
                "flex items-center gap-2 rounded-xl bg-white p-2.5 text-left text-sm ring-1",
                on ? "ring-2 ring-brand-700" : "ring-stone-200 hover:ring-brand-300",
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: swatch }}>
                {on && <Check className="size-4" />}
              </span>
              <span className="font-medium text-stone-800">{t(THEME_INFO[id].label)}</span>
            </button>
          );
        })}
      </div>
      <label className="mt-4 flex items-center gap-3 text-sm text-stone-700">
        <input
          type="checkbox"
          className="size-5 accent-brand-800"
          checked={look.largeText}
          onChange={(e) => choose({ ...look, largeText: e.target.checked })}
        />
        {t("Larger text (easier to read from across the bar)")}
      </label>
      <p className="mt-2 h-5 text-xs text-stone-400">{pending ? t("Saving…") : saved ? t("Saved") : ""}</p>
    </Card>
  );
}

const MOODS: MascotMood[] = ["happy", "cheer", "sleepy", "worried"];

export function MascotDesigner({ initial, canEdit }: { initial: MascotSettings; canEdit: boolean }) {
  const t = useT();
  const [m, setM] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<MascotSettings>) => {
    setM((x) => ({ ...x, ...patch }));
    setDirty(true);
    setStatus(null);
  };
  const pill = (on: boolean) =>
    cn(
      "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset touch:py-2",
      on ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50",
    );

  return (
    <Card className="p-5">
      <h2 className="font-semibold text-stone-900">{t("Shop mascot")}</h2>
      <p className="mb-4 text-sm text-stone-500">
        {t("A little coworker that greets everyone on Today and reacts to how the shift is going. Tap it for a chat.")}
      </p>
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl bg-brand-50 p-4">
        {MOODS.map((mood) => (
          <Mascot key={mood} settings={m} mood={mood} className="size-20" title={m.name} animated />
        ))}
      </div>
      {canEdit ? (
        <div className="space-y-4">
          <label className="flex items-center gap-3 text-sm text-stone-700">
            <input type="checkbox" className="size-5 accent-brand-800" checked={m.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
            {t("Show the mascot on Today")}
          </label>
          <label className="block max-w-xs text-sm">
            <span className="mb-1 block font-medium text-stone-700">{t("Name")}</span>
            <input className={inputClass} value={m.name} maxLength={24} onChange={(e) => set({ name: e.target.value })} />
          </label>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700">{t("Drawing style")}</legend>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              {MASCOT_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={m.style === st}
                  onClick={() => set({ style: st })}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl bg-white p-2 text-sm ring-1",
                    m.style === st ? "ring-2 ring-brand-700" : "ring-stone-200 hover:ring-brand-300",
                  )}
                >
                  <Mascot settings={{ ...m, style: st }} className="size-14" />
                  <span className="font-medium text-stone-800">{t(MASCOT_STYLE_LABELS[st])}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700">{t("Character")}</legend>
            <div className="flex flex-wrap gap-2">
              {MASCOT_KINDS.map((k) => (
                <button key={k} type="button" aria-pressed={m.kind === k} onClick={() => set({ kind: k })} className={pill(m.kind === k)}>
                  {t(MASCOT_LABELS[k])}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700">{t("Colour")}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {MASCOT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={m.color === c}
                  onClick={() => set({ color: c })}
                  className={cn("size-9 rounded-full ring-1 ring-black/10", m.color === c && "ring-2 ring-brand-800 ring-offset-2")}
                  style={{ background: c }}
                />
              ))}
              <input
                type="color"
                aria-label={t("Pick any colour")}
                value={m.color}
                onChange={(e) => set({ color: e.target.value })}
                className="size-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700">{t("Wearing")}</legend>
            <div className="flex flex-wrap gap-2">
              {MASCOT_ACCESSORIES.map((a) => (
                <button key={a} type="button" aria-pressed={m.accessory === a} onClick={() => set({ accessory: a })} className={pill(m.accessory === a)}>
                  {t(MASCOT_LABELS[a])}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex items-center justify-end gap-3">
            {status && <span className="text-sm text-stone-500">{status}</span>}
            <Button
              variant="primary"
              disabled={pending || !dirty}
              onClick={() =>
                startTransition(async () => {
                  const res = await saveMascot(m);
                  if (res.ok) {
                    setDirty(false);
                    setStatus(t("Saved"));
                  } else setStatus(t(res.error));
                })
              }
            >
              {pending ? t("Saving…") : t("Save mascot")}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-stone-500">{t("The owner or a manager chooses the mascot.")}</p>
      )}
    </Card>
  );
}
