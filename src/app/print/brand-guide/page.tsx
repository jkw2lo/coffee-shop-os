import type { Metadata } from "next";
import { connection } from "next/server";
import { FONT_FAMILY } from "@/components/brand/fonts";
import { LOGO_VARIANTS, LogoVariantArt } from "@/components/brand/logo-variants";
import { Mascot } from "@/components/mascot/mascot";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/translate";
import { COLOR_ROLE_LABELS, FONT_LABELS, type ColorRole } from "@/core/brand/kit";
import { getBrandKit } from "@/lib/brand/queries";
import { MASCOT_STYLE_LABELS } from "@/core/mascot";
import { getMascotSettings } from "@/lib/mascot-data";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Brand guide" };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");

/** A one-page brand guide to hand to printers and designers. */
export default async function BrandGuidePage() {
  await requireCapability("manageBrand");
  await connection(); // stamped with today's date
  const [{ kit }, mascot, t, locale] = await Promise.all([getBrandKit(), getMascotSettings(), getT(), getLocale()]);
  const heading = FONT_FAMILY[kit.headingFont];
  const body = FONT_FAMILY[kit.bodyFont];
  const shown = LOGO_VARIANTS.filter((v) => ["full", "reversed", "one-dark", "avatar"].includes(v.id));
  const contact = [kit.contact.website, kit.contact.instagram && `@${kit.contact.instagram.replace(/^@/, "")}`, kit.contact.phone, kit.contact.email, kit.contact.address].filter(Boolean);

  return (
    <>
      <PrintToolbar title={t("Brand guide")} note={kit.name} />
      <div className="mx-auto max-w-3xl space-y-10 px-6 pb-12 print:max-w-none print:space-y-7 print:px-0">
        <header className="flex items-center gap-6 border-b-2 border-stone-900 pb-5">
          <div className="size-24 shrink-0 [&>svg]:h-full [&>svg]:w-full">
            <LogoVariantArt kit={kit} v={LOGO_VARIANTS[0]} />
          </div>
          <div>
            <h1 className="text-4xl" style={{ fontFamily: heading }}>{kit.name}</h1>
            {kit.tagline && <p className="text-lg text-stone-600" style={{ fontFamily: body }}>{kit.tagline}</p>}
            <p className="mt-1 text-sm text-stone-500">
              {t("Brand guide")} · {formatDate(locale, new Date(), { dateStyle: "long" })}
            </p>
          </div>
        </header>

        <section className="break-inside-avoid">
          <h2 className="mb-3 text-xl font-bold">{t("Logo")}</h2>
          <div className="grid grid-cols-4 gap-3">
            {shown.map((v) => (
              <figure key={v.id} className="text-center">
                <div className="aspect-square overflow-hidden rounded-lg ring-1 ring-stone-200 [&>svg]:h-full [&>svg]:w-full">
                  <LogoVariantArt kit={kit} v={v} />
                </div>
                <figcaption className="mt-1 text-xs text-stone-600">{t(v.label)}</figcaption>
              </figure>
            ))}
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-700">
            <li>{t("Leave clear space around the logo of at least a quarter of its height.")}</li>
            <li>{t("Don't stretch, rotate, recolour or add shadows to it.")}</li>
            <li>{t("On photos or dark colours, use the reversed or light version.")}</li>
          </ul>
        </section>

        <section className="break-inside-avoid">
          <h2 className="mb-3 text-xl font-bold">{t("Colours")}</h2>
          <div className="grid grid-cols-5 gap-3">
            {(Object.keys(kit.colors) as ColorRole[]).map((role) => (
              <div key={role} className="overflow-hidden rounded-lg ring-1 ring-stone-200">
                <div className="h-20" style={{ background: kit.colors[role] }} />
                <div className="p-2 text-xs">
                  <p className="font-semibold text-stone-900">{t(COLOR_ROLE_LABELS[role].label)}</p>
                  <p className="font-mono text-stone-700 uppercase">{kit.colors[role]}</p>
                  <p className="font-mono text-stone-500">RGB {rgb(kit.colors[role])}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="break-inside-avoid">
          <h2 className="mb-3 text-xl font-bold">{t("Fonts")}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg p-4 ring-1 ring-stone-200">
              <p className="text-xs text-stone-500">{t("Headings and logo")} · {FONT_LABELS[kit.headingFont].split(" (")[0]}</p>
              <p className="mt-1 text-4xl" style={{ fontFamily: heading }}>Aa Bb Cc 123</p>
              <p className="mt-1 text-2xl" style={{ fontFamily: heading }}>{t("Maple Oat Latte")}</p>
            </div>
            <div className="rounded-lg p-4 ring-1 ring-stone-200">
              <p className="text-xs text-stone-500">{t("Body text")} · {FONT_LABELS[kit.bodyFont].split(" (")[0]}</p>
              <p className="mt-1 text-4xl" style={{ fontFamily: body }}>Aa Bb Cc 123</p>
              <p className="mt-1 text-sm text-stone-700" style={{ fontFamily: body }}>
                {t("Espresso, oat milk and real maple syrup. Hot or iced, available while it lasts.")}
              </p>
            </div>
          </div>
        </section>

        {(kit.voice || contact.length > 0) && (
          <section className="grid break-inside-avoid grid-cols-2 gap-6">
            {kit.voice && (
              <div>
                <h2 className="mb-2 text-xl font-bold">{t("How we sound")}</h2>
                <p className="text-sm whitespace-pre-line text-stone-700">{kit.voice}</p>
              </div>
            )}
            {contact.length > 0 && (
              <div>
                <h2 className="mb-2 text-xl font-bold">{t("Contact details")}</h2>
                <ul className="space-y-0.5 text-sm text-stone-700">
                  {contact.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {mascot.enabled && (
          <section className="break-inside-avoid">
            <h2 className="mb-1 text-xl font-bold">{t("Mascot")}</h2>
            <p className="mb-3 text-sm text-stone-600">
              {t("{name}, drawn in the {style} style.", { name: mascot.name, style: t(MASCOT_STYLE_LABELS[mascot.style]).toLowerCase() })}
            </p>
            <div className="flex gap-4">
              {(["happy", "cheer", "sleepy", "worried"] as const).map((mood) => (
                <Mascot key={mood} settings={mascot} mood={mood} className="size-24" title={mascot.name} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
