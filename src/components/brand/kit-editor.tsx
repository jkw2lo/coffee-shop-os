"use client";

import { formatMoney } from "@/core/money";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { Check, ImageUp, Wand2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { InfoTip } from "@/components/info-tip";
import { Button, Card, cn, inputClass } from "@/components/ui";
import { saveBrandKit } from "@/lib/brand/actions";
import { defaultDesign } from "@/core/brand/designs";
import {
  COLOR_ROLE_LABELS,
  FONT_IDS,
  FONT_LABELS,
  FONT_PAIRS,
  initialsOf,
  LOGO_ICONS,
  LOGO_STYLE_LABELS,
  LOGO_STYLES,
  PALETTES,
  type BrandKit,
  type ColorRole,
  type LogoMade,
} from "@/core/brand/kit";
import { TextInput } from "./controls";
import { DesignArt } from "./design-art";
import { FONT_BOLD, FONT_FAMILY } from "./fonts";
import { IconArt, Logo } from "./logo";
import { uploadBrandImage } from "./upload";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-stone-900">{title}</h2>
      {hint && <p className="mt-0.5 mb-4 text-sm text-stone-500">{hint}</p>}
      <div className={cn("space-y-4", !hint && "mt-4")}>{children}</div>
    </Card>
  );
}

export function KitEditor({ initial, saved, owner }: { initial: BrandKit; saved: boolean; owner: string }) {
  const t = useT();
  const [kit, setKit] = useState(initial);
  const [dirty, setDirty] = useState(!saved);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const update = (patch: Partial<BrandKit>) => {
    setKit((k) => ({ ...k, ...patch }));
    setDirty(true);
    setStatus(null);
  };
  const updateMade = (patch: Partial<LogoMade>) =>
    update({ logo: { ...kit.logo, made: { ...kit.logo.made, ...patch } } as BrandKit["logo"] });
  const setColor = (role: ColorRole, hex: string) => update({ colors: { ...kit.colors, [role]: hex } });
  const madeKit: BrandKit = { ...kit, logo: { source: "made", made: kit.logo.made } };

  async function upload(file: File) {
    setUploading(true);
    setStatus(null);
    try {
      const name = await uploadBrandImage(file);
      update({ logo: { source: "upload", file: name, made: kit.logo.made } });
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  function save() {
    startTransition(async () => {
      const res = await saveBrandKit(kit);
      if (res.ok) {
        setDirty(false);
        setStatus({ ok: true, text: "Saved. Your designs now use this kit." });
      } else setStatus({ ok: false, text: res.error });
    });
  }

  const ctx = { tagline: kit.tagline, owner, ...kit.contact };

  return (
    <div className="grid grid-cols-1 gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <p className="flex items-center gap-1.5 text-sm text-stone-600"><Tr text={"Set these once and every cup, bag, card and sign uses them."} />{" "}<InfoTip id="brand.kit" />
        </p>

        <Section title={t("Name")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label={t("Shop name")} value={kit.name} max={60} onChange={(v) => update({ name: v })} />
            <TextInput
              label={t("Tagline")}
              value={kit.tagline}
              max={80}
              placeholder={t("Small-batch coffee, big hellos")}
              hint={t("Shows on cups, bags and cards.")}
              onChange={(v) => update({ tagline: v })}
            />
          </div>
        </Section>

        <Section title={t("Logo")} hint={t("Already have one? Upload it. If not, make a simple one here; you can swap it later.")}>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={kit.logo.source === "made" ? "primary" : "secondary"}
              onClick={() => update({ logo: { source: "made", made: kit.logo.made } })}
            >
              <Wand2 className="size-4" />{" "}<Tr text={"Make one"} /></Button>
            <label
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium ring-1 ring-inset",
                kit.logo.source === "upload" ? "bg-brand-800 text-white ring-brand-800" : "bg-white text-stone-800 ring-stone-300 hover:bg-stone-50",
              )}
            >
              <ImageUp className="size-4" /> {uploading ? <Tr text={"Uploading…"} /> : <Tr text={"Upload my logo"} />}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {kit.logo.source === "upload" ? (
            <div className="flex items-center gap-4">
              <div className="flex size-32 items-center justify-center rounded-xl bg-[repeating-conic-gradient(#f5f5f4_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-2 ring-1 ring-stone-200">
                <Logo kit={kit} className="size-full" />
              </div>
              <div className="text-sm text-stone-600">
                <p><Tr text={"A PNG with a transparent background works best on coloured cups and bags."} /></p>
                <button
                  type="button"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-red-700"
                  onClick={() => update({ logo: { source: "made", made: kit.logo.made } })}
                >
                  <X className="size-4" />{" "}<Tr text={"Remove and use a made logo"} /></button>
              </div>
            </div>
          ) : (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-stone-700"><Tr text={"Style"} /></legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {LOGO_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      aria-pressed={kit.logo.made.style === style}
                      onClick={() => updateMade({ style })}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl bg-white p-2 text-xs text-stone-600 ring-1",
                        kit.logo.made.style === style ? "ring-2 ring-brand-700" : "ring-stone-200 hover:ring-brand-300",
                      )}
                    >
                      <span className="flex aspect-square w-full items-center justify-center">
                        <Logo
                          kit={{ ...madeKit, logo: { source: "made", made: { ...kit.logo.made, style } } }}
                          className="max-h-full w-full"
                        />
                      </span>
                      <Tr text={LOGO_STYLE_LABELS[style]} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-stone-700"><Tr text={"Icon"} /></legend>
                <div className="flex flex-wrap gap-2">
                  {LOGO_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      aria-label={icon === "none" ? t("No icon") : `${icon} icon`}
                      aria-pressed={kit.logo.made.icon === icon}
                      onClick={() => updateMade({ icon })}
                      className={cn(
                        "flex size-12 items-center justify-center rounded-lg bg-white ring-1",
                        kit.logo.made.icon === icon ? "ring-2 ring-brand-700" : "ring-stone-200 hover:ring-brand-300",
                      )}
                    >
                      {icon === "none" ? (
                        <span className="text-xs text-stone-500"><Tr text={"None"} /></span>
                      ) : (
                        <svg viewBox="0 0 100 100" className="size-8">
                          <IconArt icon={icon} color={kit.colors.primary} weight={7} />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <TextInput label={t("Logo text")} value={kit.logo.made.text} max={40} onChange={(v) => updateMade({ text: v })} />
                <TextInput
                  label={t("Small line")}
                  value={kit.logo.made.subtext}
                  max={50}
                  placeholder={t("Coffee · Est. 2026")}
                  onChange={(v) => updateMade({ subtext: v })}
                />
                <TextInput
                  label={t("Initials")}
                  value={kit.logo.made.initials}
                  max={3}
                  hint={t("For the monogram.")}
                  placeholder={initialsOf(kit.name)}
                  onChange={(v) => updateMade({ initials: v.toUpperCase() })}
                />
              </div>
            </>
          )}
        </Section>

        <Section title={t("Colours")} hint={t("Start from a palette, then tweak any colour.")}>
          <div className="flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => update({ colors: p.colors })}
                className="flex items-center gap-2 rounded-lg bg-white py-1.5 pr-3 pl-1.5 text-sm text-stone-700 ring-1 ring-stone-200 hover:ring-brand-300"
              >
                <span className="flex overflow-hidden rounded-md ring-1 ring-black/10">
                  {Object.values(p.colors).map((c, i) => (
                    <span key={i} className="h-6 w-3" style={{ background: c }} />
                  ))}
                </span>
                {t(p.name)}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(COLOR_ROLE_LABELS) as ColorRole[]).map((role) => (
              <div key={role} className="flex items-center gap-3">
                <input
                  type="color"
                  aria-label={t("{color} colour", { color: t(COLOR_ROLE_LABELS[role].label) })}
                  value={kit.colors[role]}
                  onChange={(e) => setColor(role, e.target.value)}
                  className="size-10 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-stone-800"><Tr text={COLOR_ROLE_LABELS[role].label} /></span>
                    <input
                      aria-label={t("{color} hex code", { color: t(COLOR_ROLE_LABELS[role].label) })}
                      className="w-24 rounded border-0 bg-stone-100 px-1.5 py-0.5 font-mono text-xs text-stone-700"
                      value={kit.colors[role]}
                      maxLength={7}
                      onChange={(e) => {
                        const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                        if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setColor(role, v);
                      }}
                    />
                  </div>
                  <p className="truncate text-xs text-stone-500"><Tr text={COLOR_ROLE_LABELS[role].hint} /></p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("Fonts")} hint={t("One for headings and your logo, one for everything else.")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FONT_PAIRS.map((p) => {
              const on = kit.headingFont === p.heading && kit.bodyFont === p.body;
              return (
                <button
                  key={p.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update({ headingFont: p.heading, bodyFont: p.body })}
                  className={cn(
                    "rounded-xl bg-white p-3 text-left ring-1",
                    on ? "ring-2 ring-brand-700" : "ring-stone-200 hover:ring-brand-300",
                  )}
                >
                  <span
                    className="block truncate text-xl text-stone-900"
                    style={{ fontFamily: FONT_FAMILY[p.heading], fontWeight: FONT_BOLD[p.heading] }}
                  >
                    {t(p.name)}
                  </span>
                  <span className="block text-xs text-stone-500" style={{ fontFamily: FONT_FAMILY[p.body] }}><Tr text={"Latte"} /> · {formatMoney(4.75)}</span>
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["headingFont", "bodyFont"] as const).map((key) => (
              <label key={key} className="block">
                <span className="mb-1 block text-sm font-medium text-stone-700">{key === "headingFont" ? <Tr text={"Heading font"} /> : <Tr text={"Body font"} />}</span>
                <select className={inputClass} value={kit[key]} onChange={(e) => update({ [key]: e.target.value } as Partial<BrandKit>)}>
                  {FONT_IDS.map((id) => (
                    <option key={id} value={id}>
                      {t(FONT_LABELS[id])}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block truncate text-lg text-stone-800" style={{ fontFamily: FONT_FAMILY[kit[key]] }}>
                  {kit.name}
                </span>
              </label>
            ))}
          </div>
        </Section>

        <Section title={t("Contact details")} hint={t("Used on business cards, bags and cups. Leave out anything you don't want printed.")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label={t("Website")} value={kit.contact.website} max={80} placeholder={t("mycoffee.com")} onChange={(v) => update({ contact: { ...kit.contact, website: v } })} />
            <TextInput label={t("Instagram")} value={kit.contact.instagram} max={40} placeholder={t("@mycoffee")} onChange={(v) => update({ contact: { ...kit.contact, instagram: v } })} />
            <TextInput label={t("Phone")} value={kit.contact.phone} max={30} onChange={(v) => update({ contact: { ...kit.contact, phone: v } })} />
            <TextInput label={t("Email")} value={kit.contact.email} max={80} onChange={(v) => update({ contact: { ...kit.contact, email: v } })} />
          </div>
          <TextInput label={t("Address")} value={kit.contact.address} max={120} onChange={(v) => update({ contact: { ...kit.contact, address: v } })} />
        </Section>

        <Section title={t("How you sound")} hint={t("A few words for whoever writes your signs, menus and posts.")}>
          <TextInput
            label={t("Brand voice")}
            multiline
            max={600}
            value={kit.voice}
            placeholder={t("Warm and neighbourly. Short sentences. We say 'hi', not 'greetings'. No exclamation marks on prices.")}
            onChange={(v) => update({ voice: v })}
          />
        </Section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-2">
            <div className="flex aspect-square items-center justify-center p-5" style={{ background: kit.colors.paper }}>
              <Logo kit={kit} className="max-h-full w-full" />
            </div>
            <div className="flex aspect-square items-center justify-center p-5" style={{ background: kit.colors.primary }}>
              <Logo kit={kit} tone="reverse" className="max-h-full w-full" />
            </div>
          </div>
          <div className="flex">
            {Object.values(kit.colors).map((c, i) => (
              <span key={i} className="h-8 flex-1" style={{ background: c }} />
            ))}
          </div>
          <div className="p-4" style={{ background: kit.colors.paper, color: kit.colors.ink }}>
            <p className="text-2xl" style={{ fontFamily: FONT_FAMILY[kit.headingFont], fontWeight: FONT_BOLD[kit.headingFont] }}>
              {kit.name}
            </p>
            <p className="text-sm" style={{ fontFamily: FONT_FAMILY[kit.bodyFont] }}>
              {kit.tagline || <Tr text={"Your tagline goes here."} />}
            </p>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {(["cup", "bag"] as const).map((k) => (
            <DesignArt
              key={k}
              kind={k}
              kit={kit}
              data={defaultDesign(k, ctx)}
              className="overflow-hidden rounded-xl ring-1 ring-stone-200 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            />
          ))}
        </div>
        <DesignArt
          kind="card"
          kit={kit}
          data={defaultDesign("card", ctx)}
          view="back"
          className="overflow-hidden rounded-xl shadow-sm ring-1 ring-stone-200 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        />
      </aside>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3">
          {status && (
            <p className={cn("flex items-center gap-1.5 text-sm", status.ok ? "text-emerald-700" : "text-red-600")}>
              {status.ok && <Check className="size-4" />} <Tr text={status.text} />
            </p>
          )}
          {!status && dirty && <p className="text-sm text-stone-500"><Tr text={"Unsaved changes"} /></p>}
          <Button variant="primary" disabled={pending || !dirty} onClick={save}>
            {pending ? <Tr text={"Saving…"} /> : <Tr text={"Save kit"} />}
          </Button>
        </div>
      </div>
    </div>
  );
}
