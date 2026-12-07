"use client";

import { Activity, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { runPulse } from "@/lib/ai/actions";
import type { PulseReport } from "@/lib/ai/schemas";
import { CopyPrompt } from "./copy-prompt";

export type PulseView = { id: string; date: string; data: PulseReport };

const MOOD: Record<PulseReport["mood"], { label: string; tone: "green" | "amber" | "red" }> = {
  calm: { label: "Looking steady", tone: "green" },
  watch: { label: "Worth a look", tone: "amber" },
  act: { label: "Needs attention", tone: "red" },
};
const SEVERITY: Record<PulseReport["findings"][number]["severity"], string> = {
  note: "border-stone-300",
  watch: "border-amber-400",
  act: "border-red-500",
};
const AREA_LABELS: Record<PulseReport["findings"][number]["area"], string> = {
  sales: "Sales",
  menu: "Menu",
  stock: "Stock",
  waste: "Waste",
  checklists: "Checklists",
  team: "Team",
  equipment: "Equipment",
  other: "Other",
};

export function PulsePanel({
  hasKey,
  canRun,
  latest,
  history,
  prompt,
}: {
  hasKey: boolean;
  canRun: boolean;
  latest: PulseView | null;
  history: PulseView[];
  prompt: string;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<PulseView | null>(latest);
  const shown = open ?? latest;

  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-stone-900">
            <Activity className="size-4 text-brand-700" /> {t("Pulse check")}
          </h2>
          <p className="text-sm text-stone-500">
            {t("A second pair of eyes across sales, stock, waste, checklists and hours, for patterns the regular alerts don't catch.")}
          </p>
        </div>
        {hasKey && canRun && (
          <Button
            variant="primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                setOpen(null);
                const res = await runPulse();
                if (!res.ok) setError(t(res.error));
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Activity className="size-4" />}
            {pending ? t("Checking…") : t("Run a pulse check")}
          </Button>
        )}
      </div>
      {pending && <p className="mb-3 text-sm text-stone-500">{t("Claude is reading the last four weeks of records. This takes a minute.")}</p>}
      {error && <p className="mb-3 text-sm text-red-700">{error}</p>}

      {canRun && !hasKey && (
        <CopyPrompt
          prompt={prompt}
          note={t("No API key yet. Copy this prompt into Claude for the same check. It includes your shop's numbers for the last four weeks, but no staff names.")}
        />
      )}

      {shown && (
        <div className="mt-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone={MOOD[shown.data.mood].tone}>{t(MOOD[shown.data.mood].label)}</Badge>
            <span className="text-sm text-stone-400">{shown.date}</span>
          </div>
          <p className="mb-3 font-medium text-stone-900">{shown.data.headline}</p>
          <ul className="space-y-3">
            {shown.data.findings.map((f, i) => (
              <li key={i} className={cn("border-l-4 pl-3", SEVERITY[f.severity])}>
                <p className="text-sm font-semibold text-stone-900">
                  {f.title} <span className="font-normal text-stone-400">· {t(AREA_LABELS[f.area])}</span>
                </p>
                <p className="text-sm text-stone-600">{f.detail}</p>
                <p className="mt-1 text-sm text-stone-800">
                  <span className="font-medium">{t("Next step:")}</span> {f.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {history.length > 1 && (
        <div className="mt-5 border-t border-stone-100 pt-3">
          <p className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">{t("Earlier checks")}</p>
          <ul className="space-y-1">
            {history.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => setOpen(h)}
                  className={cn("w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-stone-50", shown?.id === h.id && "bg-stone-100")}
                >
                  <span className="text-stone-400">{h.date}</span> <span className="text-stone-700">{h.data.headline}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
