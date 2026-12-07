import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { TodayLowStock, TodayOrders } from "@/components/today-stock";
import { TodayUpkeep } from "@/components/equipment/today-upkeep";
import { TodayReads } from "@/components/training/today-reads";
import { SetupBanner } from "@/components/setup/setup-banner";
import { GradualCard } from "@/components/setup/gradual-card";
import { ClockCard } from "@/components/timeclock/clock-card";
import { TodayMascot } from "@/components/mascot/today-mascot";
import { TodayTrendNudge } from "@/components/ai/today-trend-nudge";
import { TodayAttention } from "@/components/today/today-attention";
import { PageHeader, Skeleton } from "@/components/ui";
import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";

export default async function TodayPage({ searchParams }: PageProps<"/">) {
  const t = await getT();
  const [user, { on }] = await Promise.all([getCurrentUser(), getFeatures()]);

  return (
    <>
      <PageHeader
        title={t("Hi {name}", { name: user.name.split(" ")[0] })}
        info={<InfoTip id="today" />}
        description={t("Here's what needs your attention.")}
        actions={
          <Suspense fallback={null}>
            <TodayMascot />
          </Suspense>
        }
      />

      <Suspense fallback={null}>
        <DeniedNotice searchParams={searchParams} />
      </Suspense>

      {user.can.editRecipes && (
        <Suspense fallback={null}>
          <SetupBanner />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <ClockCard />
      </Suspense>

      {user.can.manageSettings && (
        <Suspense fallback={null}>
          <GradualCard />
        </Suspense>
      )}

      <Suspense fallback={<Skeleton className="mb-8 h-28" />}>
        <TodayAttention />
      </Suspense>

      {user.can.editRecipes && (
        <Suspense fallback={null}>
          <TodayTrendNudge />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <TodayReads />
      </Suspense>

      <div className="space-y-8">
        {user.can.viewPlaybook && on.checklists && (
          <Suspense fallback={null}>
            <TodayChecklists attentionOnly />
          </Suspense>
        )}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-6 [&:empty]:hidden">
          {on.inventory && (
            <Suspense fallback={null}>
              <TodayOrders />
            </Suspense>
          )}
          {on.inventory && (
            <Suspense fallback={null}>
              <TodayLowStock />
            </Suspense>
          )}
          {user.can.viewPlaybook && on.upkeep && (
            <Suspense fallback={null}>
              <TodayUpkeep />
            </Suspense>
          )}
        </div>
      </div>
    </>
  );
}

/** Shown after a redirect from a page this person's role can't open. */
async function DeniedNotice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { denied } = await searchParams;
  if (!denied) return null;
  return (
    <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
      <Tr text={"Your role can't open that page. Ask the owner if you need access."} />
    </p>
  );
}
