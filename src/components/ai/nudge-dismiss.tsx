"use client";

import { X } from "lucide-react";
import { useTransition } from "react";
import { useT } from "@/i18n/client";
import { dismissReport, dismissSeasonNudge } from "@/lib/ai/actions";

export function NudgeDismiss({ reportId, season }: { reportId?: string; season?: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          if (reportId) await dismissReport(reportId);
          else if (season) await dismissSeasonNudge(season);
        })
      }
      className="shrink-0 rounded-lg p-2 text-stone-400 hover:bg-white/60 hover:text-stone-600"
      aria-label={t("Not now")}
      title={t("Not now")}
    >
      <X className="size-4" />
    </button>
  );
}
