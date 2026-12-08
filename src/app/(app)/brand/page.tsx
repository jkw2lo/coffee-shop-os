import { GuideTip } from "@/components/guide-tip/guide-tip";
import { LocalDate } from "@/components/local-date";
import { getT } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { Plus, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DesignArt } from "@/components/brand/design-art";
import { Logo } from "@/components/brand/logo";
import { InfoTip } from "@/components/info-tip";
import { LinkButton } from "@/components/ui";
import { DESIGN_KINDS } from "@/db/schema";
import { createDesign } from "@/lib/brand/actions";
import { DESIGN_INFO, defaultDesign } from "@/core/brand/designs";
import { FONT_LABELS } from "@/core/brand/kit";
import { designContext, getBrandKit, getDesigns, getMenuSource } from "@/lib/brand/queries";
import { getBoardSources } from "@/lib/menus/queries";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { connection } from "next/server";
import { requireCapability } from "@/lib/session";
import { getMascotSettings } from "@/lib/mascot-data";

export const metadata: Metadata = { title: "Brand studio" };

export default async function BrandStudioPage() {
  const user = await requireCapability("manageBrand");
  const t = await getT();
  const { kit, saved } = await getBrandKit();
  await connection();
  const shop = await getMainLocation();
  const [designs, menu, board, mascotSettings] = await Promise.all([getDesigns(kit), getMenuSource(), getBoardSources(shopDate(nowMs(), shop.timezone)), getMascotSettings()]);
  const mascot = mascotSettings.enabled ? mascotSettings : null;
  const ctx = designContext(kit, user.name);

  return (
    <>
      {!saved && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:flex-row sm:items-center">
          <Sparkles className="hidden size-6 shrink-0 text-brand-700 sm:block" />
          <p className="flex-1 text-sm text-stone-700">
            <span className="font-semibold text-stone-900"><Tr text={"You're using the starter brand kit."} /></span>{" "}<Tr text={"Upload your logo or make one, then pick colours and fonts. Everything below updates to match."} /></p>
          <LinkButton href="/brand/kit" variant="primary" size="sm"><Tr text={"Set up brand kit"} /></LinkButton>
        </div>
      )}

      <Link
        href="/brand/kit"
        className="mb-8 flex flex-wrap items-center gap-5 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:ring-brand-300"
      >
        <Logo kit={kit} className="size-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-stone-900">{kit.name}</p>
          {kit.tagline && <p className="text-sm text-stone-600">{kit.tagline}</p>}
          <p className="mt-1 text-xs text-stone-500">
            {FONT_LABELS[kit.headingFont].split(" (")[0]} + {FONT_LABELS[kit.bodyFont].split(" (")[0]}
          </p>
        </div>
        <div className="flex gap-1.5">
          {Object.values(kit.colors).map((c, i) => (
            <span key={i} className="size-8 rounded-lg ring-1 ring-black/10" style={{ background: c }} />
          ))}
        </div>
        <span className="text-sm font-medium text-brand-700"><Tr text={"Edit kit →"} /></span>
      </Link>

      <h2 className="mb-3 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Make something"} />{" "}<InfoTip id="brand.designs" />
      </h2>
      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {DESIGN_KINDS.map((kind) => (
          <form key={kind} action={createDesign.bind(null, kind)}>
            <button
              type="submit"
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl bg-white text-left ring-1 ring-stone-200 hover:ring-brand-400"
            >
              <span className="flex aspect-square items-center justify-center overflow-hidden bg-stone-100 p-3">
                <DesignArt
                  kind={kind}
                  kit={kit}
                  data={defaultDesign(kind, ctx)}
                  menu={menu}
                  menus={board.sources}
                  mascot={mascot}
                  className="w-full overflow-hidden rounded-md shadow-sm [&>svg]:block [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:w-full"
                />
              </span>
              <span className="flex flex-1 flex-col p-3">
                <span className="flex items-center gap-1 font-medium text-stone-900">
                  <Plus className="size-4 text-brand-700" /> {t(DESIGN_INFO[kind].label)}
                </span>
                <span className="mt-0.5 text-xs text-stone-500">{t(DESIGN_INFO[kind].blurb)}</span>
              </span>
            </button>
          </form>
        ))}
      </div>

      <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Your designs"} /></h2>
      {designs.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-stone-500 ring-1 ring-stone-200"><Tr text={"Nothing yet. Pick something above to start; it opens with your kit already applied."} /></p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {designs.map((d) => (
            <Link
              key={d.id}
              href={`/brand/designs/${d.id}`}
              className="flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-stone-200 hover:ring-brand-400"
            >
              <span className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-stone-100 p-3">
                <DesignArt
                  kind={d.kind}
                  kit={kit}
                  data={d.data}
                  menu={menu}
                  menus={board.sources}
                  mascot={mascot}
                  className="flex h-full w-full items-center justify-center [&>svg]:block [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:rounded-md [&>svg]:shadow-sm"
                />
              </span>
              <span className="p-3">
                <span className="block truncate font-medium text-stone-900">{d.name}</span>
                <span className="text-xs text-stone-500">
                  {t(DESIGN_INFO[d.kind].label)} · <LocalDate value={d.updatedAt} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
      <GuideTip id="brand" />
    </>
  );
}
