import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ArrowRight, Sparkles } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { getGuideHidden, getSetupSteps } from "@/lib/setup/progress";
import { HideGuideButton } from "./step-controls";

/** Today's nudge for owners and managers until setup is done or they hide it. */
export async function SetupBanner() {
  const t = await getT();
  const [steps, hidden] = await Promise.all([getSetupSteps(t), getGuideHidden()]);
  const required = steps.filter((s) => !s.optional);
  const done = required.filter((s) => s.status === "done").length;
  const next = steps.find((s) => s.status === "todo" && !s.optional);
  if (hidden || !next) return null;

  return (
    <div className="mb-8 flex flex-col gap-4 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:flex-row sm:items-center">
      <Sparkles className="hidden size-6 shrink-0 text-brand-700 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-stone-900"><Tr text={"Getting started · {done} of {length} done"} vars={{ done, length: required.length }} /></p>
        <p className="text-sm text-stone-600"><Tr text={"Next: {title}"} vars={{ title: next.title }} /></p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-brand-100" aria-hidden>
          <div className="h-full rounded-full bg-brand-700" style={{ width: `${(done / required.length) * 100}%` }} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <HideGuideButton hidden={false} label={t("Hide")} />
        <LinkButton href="/start" variant="primary" size="sm"><Tr text={"Continue setup"} />{" "}<ArrowRight className="size-4" />
        </LinkButton>
      </div>
    </div>
  );
}
