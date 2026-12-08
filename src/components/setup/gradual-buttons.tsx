"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { useT } from "@/i18n/client";
import { skipSuggestion, snoozeSuggestion, unlockFeature } from "@/lib/feature-actions";
import type { FeatureId } from "@/core/features";

export function GradualButtons({ feature, ready }: { feature: FeatureId; ready: boolean }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? t("Something went wrong."));
    });
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant={ready ? "primary" : "secondary"}
        disabled={pending}
        onClick={() => run(() => unlockFeature(feature))}
      >
        {ready ? t("Turn it on") : t("Turn on now")}
      </Button>
      {ready && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(snoozeSuggestion)}>
          {t("Not yet")}
        </Button>
      )}
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => skipSuggestion(feature))}>
        {t("We don't need this")}
      </Button>
      {error && <p className="w-full text-sm text-red-600">{t(error)}</p>}
    </div>
  );
}
