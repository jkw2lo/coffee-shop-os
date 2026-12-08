"use client";

import { BookOpen, Check, Timer } from "lucide-react";
import { useState, useTransition } from "react";
import { Tr } from "@/components/tr";
import { Badge, Button, Card, cn, LinkButton } from "@/components/ui";
import { useT } from "@/i18n/client";
import { addStarterProcedures } from "@/lib/setup/starter-actions";
import { STARTER_PROCEDURES } from "@/core/setup/starter-procedures";

/** Pick starter procedures; they're linked to matching checklist items. */
export function StarterProcedurePicker({ existing }: { existing: string[] }) {
  const t = useT();
  const have = new Set(existing.map((n) => n.trim().toLowerCase()));
  const already = (title: string) => have.has(title.toLowerCase()) || have.has(t(title).toLowerCase());
  const [picked, setPicked] = useState<Set<string>>(new Set(STARTER_PROCEDURES.filter((p) => !already(p.title)).map((p) => p.key)));
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ created: number; linked: number } | null>(null);

  if (done) {
    return (
      <Card className="p-6 text-center">
        <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-5" />
        </span>
        <p className="font-semibold text-stone-900">
          {t(done.created === 1 ? "Added {n} procedure" : "Added {n} procedures", { n: done.created })}
          {done.linked > 0 && ` · ${t(done.linked === 1 ? "linked to {n} checklist item" : "linked to {n} checklist items", { n: done.linked })}`}
        </p>
        <p className="mt-1 text-sm text-stone-600">{t("Edit the steps to match how your shop does it. Staff can open them from the checklists.")}</p>
        <div className="mt-4 flex justify-center gap-2">
          <LinkButton href="/playbook/procedures">{t("See procedures")}</LinkButton>
          <LinkButton href="/start" variant="primary">{t("Back to setup")}</LinkButton>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {STARTER_PROCEDURES.map((p) => {
          const have = already(p.title);
          const on = picked.has(p.key) || have;
          const timers = p.steps.filter((s) => s.timerSeconds).length;
          return (
            <label
              key={p.key}
              className={cn("flex flex-col rounded-xl bg-white p-4 ring-1", have ? "bg-stone-50 ring-stone-200" : on ? "cursor-pointer ring-2 ring-brand-600" : "cursor-pointer ring-stone-200")}
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-800"
                  checked={on}
                  disabled={have}
                  onChange={() =>
                    setPicked((s) => {
                      const n = new Set(s);
                      if (n.has(p.key)) n.delete(p.key);
                      else n.add(p.key);
                      return n;
                    })
                  }
                />
                <BookOpen className="size-4 shrink-0 text-brand-600" />
                <span className="font-semibold text-stone-900">{t(p.title)}</span>
                {have && <Badge>{t("Already added")}</Badge>}
              </span>
              <span className="mt-1 text-sm text-stone-500">{t(p.summary)}</span>
              <span className="mt-2 flex items-center gap-3 text-xs text-stone-500">
                <span>{t(p.steps.length === 1 ? "{n} step" : "{n} steps", { n: p.steps.length })}</span>
                {timers > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Timer className="size-3.5" /> {t(timers === 1 ? "{n} timer" : "{n} timers", { n: timers })}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}
        <Button
          variant="primary"
          disabled={pending || picked.size === 0}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const res = await addStarterProcedures([...picked]);
              if (res.ok) setDone(res.data);
              else setError(res.error);
            })
          }
        >
          {pending ? t("Adding…") : t(picked.size === 1 ? "Add {n} procedure" : "Add {n} procedures", { n: picked.size })}
        </Button>
      </div>
    </>
  );
}
