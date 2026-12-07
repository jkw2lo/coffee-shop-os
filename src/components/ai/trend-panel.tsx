"use client";

import { Check, ExternalLink, Loader2, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge, Button, Card, LinkButton } from "@/components/ui";
import { useT } from "@/i18n/client";
import { addIdeaAsDraft, dismissReport, scanTrends } from "@/lib/ai/actions";
import { EFFORT_LABELS, LASTS_LABELS, type TrendReport } from "@/lib/ai/schemas";
import { CopyPrompt } from "./copy-prompt";

export type TrendView = {
  id: string;
  date: string;
  dismissed: boolean;
  data: TrendReport;
  added: Record<string, string>;
  sources: { title: string; url: string }[];
};

export function TrendPanel({ hasKey, report, prompt }: { hasKey: boolean; report: TrendView | null; prompt: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);

  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-stone-900">
            <Sparkles className="size-4 text-brand-700" /> {t("Trend radar")}
          </h2>
          <p className="text-sm text-stone-500">{t("Seasonal and viral drinks worth trying, researched on the web and matched to what you already stock.")}</p>
        </div>
        {hasKey && (
          <Button
            variant="primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const res = await scanTrends();
                if (!res.ok) setError(t(res.error));
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {pending ? t("Searching…") : t("Look for trends")}
          </Button>
        )}
      </div>
      {pending && <p className="mb-3 text-sm text-stone-500">{t("Claude is reading what's new on the web. This takes a minute or two.")}</p>}
      {error && <p className="mb-3 text-sm text-red-700">{error}</p>}

      {!hasKey && (
        <CopyPrompt
          prompt={prompt}
          note={t("No API key yet. Copy this prompt into Claude (turn on web search) and it will find trends for your shop. An owner can add a key in Settings → AI helper to get ideas here.")}
        />
      )}

      {report && (
        <div className="mt-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-stone-700">
              <span className="text-stone-400">{report.date} · </span>
              {report.data.summary}
            </p>
            {!report.dismissed && (
              <button
                type="button"
                onClick={() => startTransition(async () => void (await dismissReport(report.id)))}
                className="shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
                aria-label={t("Hide from Today")}
                title={t("Hide from Today")}
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <ul className="grid gap-3 md:grid-cols-2">
            {report.data.ideas.map((idea, i) => {
              const recipeId = report.added[i];
              return (
                <li key={i} className="flex flex-col rounded-xl bg-brand-50/60 p-4 ring-1 ring-brand-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-stone-900">{idea.name}</span>
                    <Badge tone="brand">{t(LASTS_LABELS[idea.lasts])}</Badge>
                    <Badge>{t(EFFORT_LABELS[idea.effort])}</Badge>
                  </div>
                  {idea.boardName && idea.boardName !== idea.name && (
                    <p className="text-xs text-stone-500">{t("On the board: {name}", { name: idea.boardName })}</p>
                  )}
                  <p className="mt-2 text-sm text-stone-700">{idea.why}</p>
                  <p className="mt-2 text-sm text-stone-600">
                    <span className="font-medium text-stone-800">{t("Try:")}</span> {idea.howToMake}
                  </p>
                  {idea.reuses && (
                    <p className="mt-1 text-xs text-stone-500">{t("Uses what you have: {list}", { list: idea.reuses })}</p>
                  )}
                  <div className="mt-3 flex flex-1 items-end">
                    {recipeId ? (
                      <LinkButton href={`/recipes/${recipeId}`} size="sm">
                        <Check className="size-4" /> {t("Open draft")}
                      </LinkButton>
                    ) : (
                      <Button
                        size="sm"
                        disabled={adding !== null}
                        onClick={async () => {
                          setAdding(i);
                          const res = await addIdeaAsDraft(report.id, i);
                          setAdding(null);
                          if (!res.ok) setError(t(res.error));
                        }}
                      >
                        {adding === i ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} {t("Add as draft recipe")}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {report.sources.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-stone-500">{t("Sources ({n})", { n: report.sources.length })}</summary>
              <ul className="mt-2 space-y-1">
                {report.sources.map((s) => (
                  <li key={s.url}>
                    <Link href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                      {s.title} <ExternalLink className="size-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {hasKey && (
            <details className="text-sm">
              <summary className="cursor-pointer text-stone-500">{t("Or ask Claude yourself")}</summary>
              <div className="mt-2">
                <CopyPrompt prompt={prompt} note={t("The same prompt, to paste into Claude and keep chatting.")} />
              </div>
            </details>
          )}
        </div>
      )}
    </Card>
  );
}
