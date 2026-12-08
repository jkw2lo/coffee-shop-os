import { Sprout } from "lucide-react";
import { connection } from "next/server";
import { getT } from "@/i18n/server";
import { getFeatures } from "@/lib/feature-settings";
import { FEATURES, GRADUAL_PATH, MILESTONES } from "@/core/features";
import { getGradualSuggestion } from "@/lib/gradual";
import { GradualButtons } from "./gradual-buttons";

/** Step-by-step mode: Today's suggestion of the next feature to turn on. */
export async function GradualCard() {
  await connection();
  const [features, t] = await Promise.all([getFeatures(), getT()]);
  if (!features.gradual) return null;
  const s = await getGradualSuggestion(features);
  if (!s) return null;
  const f = FEATURES[s.feature];
  const later = GRADUAL_PATH.filter(
    (x) => x !== s.feature && !features.enabled.includes(x) && !features.skipped.includes(x),
  );

  return (
    <section className="mb-8 rounded-xl bg-white p-5 ring-1 ring-brand-200">
      <div className="flex gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-800">
          <Sprout className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            {s.ready ? t("Ready for something new") : t("Next up")}
          </p>
          <h2 className="text-lg font-semibold text-stone-900">{t(f.label)}</h2>
          <p className="text-sm text-stone-600">{t(f.description)}</p>
          {!s.ready && (
            <div className="mt-3 max-w-md">
              <div className="flex justify-between text-xs text-stone-500">
                <span>{t(MILESTONES[s.feature].label, { target: s.target })}</span>
                <span>
                  {s.current} / {s.target}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${(s.current / s.target) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-stone-400">
                {t("Or it's suggested anyway in {days} days.", { days: s.daysLeft })}
              </p>
            </div>
          )}
          <GradualButtons feature={s.feature} ready={s.ready} />
          {later.length > 0 && (
            <p className="mt-3 text-xs text-stone-400">
              {t("Later: {list}", { list: later.map((x) => t(FEATURES[x].label)).join(" · ") })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
