import type { Metadata } from "next";
import { connection } from "next/server";
import { Settings } from "lucide-react";
import { PulsePanel, type PulseView } from "@/components/ai/pulse-panel";
import { TrendPanel } from "@/components/ai/trend-panel";
import { InfoTip } from "@/components/info-tip";
import { LinkButton, PageHeader } from "@/components/ui";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/translate";
import { pulsePrompt, trendPrompt } from "@/lib/ai/prompts";
import { latestReports } from "@/lib/ai/queries";
import { readPulseReport, readTrendReport } from "@/lib/ai/schemas";
import { getAiSettings } from "@/lib/ai/settings";
import { shopSnapshot, trendContext } from "@/lib/ai/snapshot";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "AI helper" };

export default async function AssistantPage() {
  await connection();
  const [user, ai, t, locale] = await Promise.all([getCurrentUser(), getAiSettings(), getT(), getLocale()]);
  const canPulse = user.can.viewReports && user.can.manageStock;
  const [trends, pulses, ctx, snapshot] = await Promise.all([
    latestReports("trends", 1),
    canPulse ? latestReports("pulse", 6) : Promise.resolve([]),
    trendContext(ai.area, ai.style, locale),
    canPulse ? shopSnapshot() : Promise.resolve(null),
  ]);
  const date = (d: Date) => formatDate(locale, d, { month: "short", day: "numeric", year: "numeric" });

  const t0 = trends[0];
  const trendData = t0 && readTrendReport(t0.data);
  const trend = t0 && trendData
    ? {
        id: t0.id,
        date: date(t0.createdAt),
        dismissed: t0.dismissedAt !== null,
        data: trendData,
        added: (t0.data.added as Record<string, string> | undefined) ?? {},
        sources: t0.sources,
      }
    : null;

  const history: PulseView[] = pulses.flatMap((p) => {
    const data = readPulseReport(p.data);
    return data ? [{ id: p.id, date: date(p.createdAt), data }] : [];
  });

  return (
    <>
      <PageHeader
        title={t("AI helper")}
        info={<InfoTip id="assistant" />}
        description={t("Optional extras from Claude. They sit on top of the app's own checks and alerts, which keep working the same with or without them.")}
        actions={
          user.can.manageSettings ? (
            <LinkButton href="/settings/ai" variant="secondary">
              <Settings className="size-4" /> {ai.apiKey ? t("AI settings") : t("Add an API key")}
            </LinkButton>
          ) : undefined
        }
      />
      <div className="space-y-6">
        <TrendPanel hasKey={!!ai.apiKey} report={trend} prompt={trendPrompt(ctx)} />
        {canPulse && <PulsePanel hasKey={!!ai.apiKey} canRun={canPulse} latest={history[0] ?? null} history={history} prompt={snapshot ? pulsePrompt(snapshot, locale) : ""} />}
      </div>
    </>
  );
}
