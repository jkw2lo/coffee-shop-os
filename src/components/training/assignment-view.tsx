"use client";

import { useT, useLocale } from "@/i18n/client";
import { formatDate } from "@/i18n/translate";
import { Tr } from "@/components/tr";
import { BadgeCheck, Check, ChevronRight, ExternalLink, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ProgressBar } from "@/components/training/progress-bar";
import { Badge, Button, Card, cn } from "@/components/ui";
import { markLearned, signOffStep } from "@/lib/training/actions";
import type { AssignmentRow } from "@/lib/training/queries";

const KIND = { sop: "Procedure", recipe: "Recipe", task: "Hands-on" } as const;

export function AssignmentView({
  assignment: a,
  isTrainee,
  canManage,
}: {
  assignment: AssignmentRow;
  isTrainee: boolean;
  canManage: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
    });
  };
  const canSignOff = canManage && !isTrainee;

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook/training" className="hover:text-stone-800"><Tr text={"Training"} /></Link>
        <ChevronRight className="size-4" />
        <span>{a.pathName}</span>
      </nav>
      <header className="mb-4">
        <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{a.pathName}</h2>
        <p className="text-stone-500">
          {isTrainee ? <Tr text={"Your training"} /> : t("{name}'s training", { name: a.userName })}{" "}<Tr text={"· assigned by"} />{" "}{a.assignedBy || <Tr text={"a manager"} />}
        </p>
        <ProgressBar done={a.done} total={a.total} className="mt-3 h-2" />
        <p className="mt-1 text-sm text-stone-600">
          {a.completedAt
            ? t("Completed {date}", { date: formatDate(locale, a.completedAt, { month: "short", day: "numeric", year: "numeric" }) })
            : [t("{done} of {total} done", { done: a.done, total: a.total }), a.awaiting ? t("{n} waiting for a manager", { n: a.awaiting }) : ""].filter(Boolean).join(" · ")}
        </p>
      </header>
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><Tr text={error} /></p>}
      <Card className="divide-y divide-stone-100">
        {a.steps.map((s, i) => (
          <div key={s.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", s.state === "done" && "bg-emerald-50/40")}>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                s.state === "done" ? "bg-emerald-600 text-white" : s.state === "awaiting_signoff" ? "bg-sky-100 text-sky-800" : "bg-stone-100 text-stone-500",
              )}
            >
              {s.state === "done" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <div className="min-w-48 flex-1">
              <p className="font-medium text-stone-900">
                {s.href ? (
                  <Link href={s.href} target="_blank" className="inline-flex items-center gap-1 hover:underline">
                    {s.title} <ExternalLink className="size-3.5 text-stone-400" />
                  </Link>
                ) : (
                  s.title
                )}
              </p>
              <p className="text-xs text-stone-500">
                {KIND[s.kind]}
                {s.requiresSignoff && <Tr text={" · a manager signs off"} />}
                {s.signedOffAt && ` · ${t("signed off by {name}", { name: s.signedOffBy })}`}
              </p>
            </div>
            {s.state === "awaiting_signoff" && <Badge tone="blue"><Tr text={"Waiting for sign-off"} /></Badge>}
            {isTrainee && s.state === "todo" && (
              <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => markLearned(a.id, s.id, true))}>
                {s.kind === "task" ? <Tr text={"I've done this"} /> : <Tr text={"I've learned this"} />}
              </Button>
            )}
            {canSignOff && s.requiresSignoff && s.state !== "done" && (
              <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => signOffStep(a.id, s.id, true))}>
                <BadgeCheck className="size-4" />{" "}<Tr text={"Sign off"} /></Button>
            )}
            {canSignOff && !s.requiresSignoff && s.state === "todo" && (
              <Button size="sm" disabled={pending} onClick={() => run(() => markLearned(a.id, s.id, true))}><Tr text={"Mark learned"} /></Button>
            )}
            {(canManage || isTrainee) && s.state !== "todo" && !(s.signedOffAt && !canManage) && (
              <button
                type="button"
                aria-label={t("Undo {title}", { title: s.title })}
                disabled={pending}
                onClick={() => run(() => (s.signedOffAt && canSignOff ? signOffStep(a.id, s.id, false) : markLearned(a.id, s.id, false)))}
                className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <RotateCcw className="size-4" />
              </button>
            )}
          </div>
        ))}
      </Card>
      {isTrainee && (
        <p className="mt-3 text-sm text-stone-500"><Tr text={"Open each procedure or recipe, read it through, then mark it learned. Hands-on steps are signed off by a manager after they watch you do it."} /></p>
      )}
    </div>
  );
}
