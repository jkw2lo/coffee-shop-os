import { GuideTip } from "@/components/guide-tip/guide-tip";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ArrowRight, Check, Minus } from "lucide-react";
import type { Metadata } from "next";
import { InfoTip } from "@/components/info-tip";
import { FeaturePicker } from "@/components/settings/feature-picker";
import { HideGuideButton, StepControls } from "@/components/setup/step-controls";
import { getFeatures } from "@/lib/feature-settings";
import { Badge, Card, LinkButton, PageHeader, cn } from "@/components/ui";
import { getGuideHidden, getSetupSteps } from "@/lib/setup/progress";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Getting started" };

export default async function StartPage() {
  const t = await getT();
  const user = await requireCapability("editRecipes");
  const [steps, hidden, features] = await Promise.all([getSetupSteps(t), getGuideHidden(), getFeatures()]);
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.status === "done").length;
  const next = steps.find((s) => s.status === "todo");
  const pct = Math.round((doneCount / required.length) * 100);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t("Getting started")}
        info={<InfoTip id="setup" />}
        description={t("Work down the list at your own pace. Each step ticks itself off once it's done, and you can skip anything that doesn't fit your shop.")}
      />

      {!features.chosen && user.can.manageSettings && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-stone-900"><Tr text={"First: how much of the app do you want?"} /></h2>
          <p className="mb-4 text-sm text-stone-600"><Tr text={"Already have procedures, a stock system or a designer? Leave those parts off and use only what helps. You can change this later in Settings → Features."} /></p>
          <FeaturePicker initial={features.enabled} chosen={false} compact />
        </section>
      )}

      <Card className="mb-6 p-5">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <p className="font-semibold text-stone-900">
            {doneCount === required.length
              ? <Tr text={"You're all set up"} />
              : t("{done} of {total} essentials done", { done: doneCount, total: required.length })}
          </p>
          <HideGuideButton hidden={hidden} />
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-stone-100"
          role="progressbar"
          aria-valuenow={doneCount}
          aria-valuemin={0}
          aria-valuemax={required.length}
          aria-label={t("Setup progress")}
        >
          <div className="h-full rounded-full bg-brand-700 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {next && (
          <p className="mt-3 text-sm text-stone-600"><Tr text={"Next up:"} />{" "}<span className="font-medium text-stone-900">{next.title}</span>
          </p>
        )}
      </Card>

      <ol className="space-y-3">
        {steps.map((step, i) => {
          const isNext = step.id === next?.id;
          return (
            <li key={step.id}>
              <Card
                className={cn(
                  "p-4 sm:p-5",
                  isNext && "ring-2 ring-brand-600",
                  step.status !== "todo" && "bg-stone-50",
                )}
              >
                <div className="flex gap-4">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                      step.status === "done" && "bg-emerald-600 text-white",
                      step.status === "skipped" && "bg-stone-200 text-stone-500",
                      step.status === "todo" && (isNext ? "bg-brand-800 text-white" : "bg-stone-100 text-stone-600"),
                    )}
                    aria-hidden
                  >
                    {step.status === "done" ? (
                      <Check className="size-4" />
                    ) : step.status === "skipped" ? (
                      <Minus className="size-4" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        className={cn(
                          "font-semibold",
                          step.status === "todo" ? "text-stone-900" : "text-stone-500",
                        )}
                      >
                        {step.title}
                      </h2>
                      {step.optional && <Badge><Tr text={"Optional"} /></Badge>}
                      {step.status === "done" && <Badge tone="green"><Tr text={"Done"} /></Badge>}
                      {step.status === "skipped" && <Badge><Tr text={"Skipped"} /></Badge>}
                      {step.detail && <span className="text-sm text-stone-500">· {step.detail}</span>}
                    </div>
                    {(step.status === "todo" || isNext) && (
                      <p className="mt-1 text-sm text-stone-600">{step.why}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {step.links.map((l) => (
                        <LinkButton
                          key={l.href}
                          href={l.href}
                          size="sm"
                          variant={l.primary && step.status === "todo" ? "primary" : "secondary"}
                        >
                          {l.label}
                          {l.primary && step.status === "todo" && <ArrowRight className="size-4" />}
                        </LinkButton>
                      ))}
                      <StepControls id={step.id} status={step.status} optional={step.optional} />
                    </div>
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
      <GuideTip id="start" />
    </div>
  );
}
