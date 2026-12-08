import { Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Mascot } from "@/components/mascot/mascot";
import { getT } from "@/i18n/server";
import { latestReports } from "@/lib/ai/queries";
import { readTrendReport } from "@/lib/ai/schemas";
import { getAiSettings } from "@/lib/ai/settings";
import { getMascotSettings } from "@/lib/mascot-data";
import { hemisphereFor, SEASON_LABELS, seasonDates, seasonOf } from "@/core/menus/seasons";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { NudgeDismiss } from "./nudge-dismiss";

const DAY = 86_400_000;

/**
 * A gentle pop-up on Today for owners and managers: fresh trend ideas if the
 * AI helper found some, or once a season, an offer to look for them.
 */
export async function TodayTrendNudge() {
  await connection();
  const [user, ai] = await Promise.all([getCurrentUser(), getAiSettings()]);
  if (!user.canEditRecipes || !ai.nudges || ai.pausedNow) return null;
  const [shop, [latest], mascot, t] = await Promise.all([getMainLocation(), latestReports("trends", 1), getMascotSettings(), getT()]);
  const now = nowMs();
  const today = shopDate(now, shop.timezone);
  const hemi = hemisphereFor(shop.timezone);
  const season = seasonOf(today, hemi);
  const seasonKey = seasonDates(season, today, hemi).startsOn;

  const age = latest ? now - latest.createdAt.getTime() : Infinity;
  const report = latest && !latest.dismissedAt && age < 21 * DAY ? readTrendReport(latest.data) : null;
  const offer = !report && age > 30 * DAY && ai.nudgeDismissed !== seasonKey;
  if (!report && !offer) return null;

  const who = mascot.enabled ? mascot.name : null;
  const title = report
    ? who
      ? t(report.ideas.length === 1 ? "{name} found a trend idea" : "{name} found {n} trend ideas", { name: who, n: report.ideas.length })
      : t(report.ideas.length === 1 ? "A trend idea for your menu" : "{n} trend ideas for your menu", { n: report.ideas.length })
    : t("It's {season}. Want a few trend ideas?", { season: t(SEASON_LABELS[season]).toLowerCase() });
  const body = report
    ? report.ideas.slice(0, 3).map((i) => i.name).join(" · ")
    : ai.apiKey
      ? t("Claude can check what's seasonal or going viral and match it to what you stock.")
      : t("Copy a ready-made prompt into Claude and get ideas matched to what you stock.");

  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-50 to-amber-50 p-3 pr-2 ring-1 ring-brand-100 sm:p-4">
      {mascot.enabled ? (
        <Mascot settings={mascot} mood="cheer" animated className="size-12 shrink-0 sm:size-14" title={mascot.name} />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700">
          <Sparkles className="size-5" />
        </span>
      )}
      <Link href="/assistant" className="min-w-0 flex-1">
        <p className="font-semibold text-stone-900">{title}</p>
        <p className="truncate text-sm text-stone-600">{body}</p>
      </Link>
      <Link href="/assistant" className="hidden shrink-0 rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 sm:block">
        {report ? t("See ideas") : t("Show me")}
      </Link>
      <NudgeDismiss reportId={report ? latest!.id : undefined} season={report ? undefined : seasonKey} />
    </div>
  );
}
