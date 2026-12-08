import { ArrowLeft, CalendarRange, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { InfoTip } from "@/components/info-tip";
import { NewMenuForm } from "@/components/menus/new-menu-form";
import { SEASON_LABELS } from "@/core/menus/seasons";
import { SeasonalIdeas } from "@/components/menus/seasonal-ideas";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";
import { getLocale, getT } from "@/i18n/server";
import { formatShopDate } from "@/core/playbook/time";
import { getMenus } from "@/lib/menus/queries";
import { hemisphereFor, seasonOf } from "@/core/menus/seasons";
import { getRecipeList } from "@/lib/recipes/queries";
import { seasonalIdeas } from "@/core/setup/recipe-templates";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";

export const metadata: Metadata = { title: "Menus" };

export default async function MenusPage() {
  await connection();
  const [user, shop, t, locale, recipes] = await Promise.all([getCurrentUser(), getMainLocation(), getT(), getLocale(), getRecipeList()]);
  const today = shopDate(nowMs(), shop.timezone);
  const hemisphere = hemisphereFor(shop.timezone);
  const season = seasonOf(today, hemisphere);
  const menus = await getMenus(today);
  const ideas = seasonalIdeas(season);
  const seasonMenu = menus.find((m) => m.season === season && m.status !== "ended") ?? menus.find((m) => m.status === "live");
  const tone = { live: "green", upcoming: "blue", ended: "neutral", off: "neutral" } as const;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/recipes" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" /> {t("Recipes")}
      </Link>
      <PageHeader
        title={t("Menus")}
        info={<InfoTip id="menus" />}
        description={t("What's on offer and when: an all-day menu plus seasonal ones that come and go by date. Menu boards follow whatever is on.")}
        actions={
          <LinkButton href="/assistant" variant="secondary">
            <Sparkles className="size-4" /> {t("Trend ideas")}
          </LinkButton>
        }
      />

      <Card className="divide-y divide-stone-100">
        {menus.length === 0 && <p className="px-4 py-6 text-sm text-stone-500">{t("No menus yet. Start with your everyday menu, then add a seasonal one.")}</p>}
        {menus.map((m) => (
          <Link key={m.id} href={`/recipes/menus/${m.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-stone-50">
            <CalendarRange className="size-5 shrink-0 text-stone-400" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-stone-900">{m.name}</span>
              <span className="text-sm text-stone-500">
                {t(SEASON_LABELS[m.season])}
                {m.startsOn && ` · ${formatShopDate(m.startsOn, { locale })}`}
                {m.endsOn && ` – ${formatShopDate(m.endsOn, { year: true, locale })}`}
                {" · "}
                {t(m.itemCount === 1 ? "{n} item" : "{n} items", { n: m.itemCount })}
              </span>
            </span>
            <Badge tone={tone[m.status]}>
              {m.status === "live" ? t("On now") : m.status === "upcoming" ? t("Coming up") : m.status === "ended" ? t("Ended") : t("Off")}
            </Badge>
          </Link>
        ))}
      </Card>

      {user.canEditRecipes && (
        <>
          <SeasonalIdeas
            seasonLabel={t(SEASON_LABELS[season])}
            ideas={ideas.map((i) => ({ name: i.name, blurb: i.blurb, prices: i.prices ?? [] }))}
            menus={menus.filter((m) => m.status !== "ended").map((m) => ({ id: m.id, name: m.name }))}
            defaultMenuId={seasonMenu?.id ?? null}
            existing={recipes.filter((r) => r.status !== "archived").map((r) => r.name)}
          />
          <NewMenuForm today={today} hemisphere={hemisphere} suggested={season} />
        </>
      )}
    </div>
  );
}
