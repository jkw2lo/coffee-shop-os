"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { TrainingStepKind } from "@/db/schema";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { savePath } from "@/lib/training/actions";
import type { PathRow } from "@/lib/training/queries";

type Step = { id: string; kind: TrainingStepKind; refId: string | null; title: string; requiresSignoff: boolean };

const uid = () => crypto.randomUUID();

export function PathEditor({
  path,
  sops,
  recipes,
}: {
  path?: PathRow;
  sops: { id: string; title: string }[];
  recipes: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [name, setName] = useState(path?.name ?? "");
  const [description, setDescription] = useState(path?.description ?? "");
  const [steps, setSteps] = useState<Step[]>(
    path?.steps.map((s) => ({
      id: s.id,
      kind: s.kind,
      refId: s.refId,
      title: s.kind === "task" ? s.title : "",
      requiresSignoff: s.requiresSignoff,
    })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const add = (kind: TrainingStepKind) =>
    setSteps((l) => [...l, { id: uid(), kind, refId: null, title: "", requiresSignoff: kind !== "sop" }]);
  const update = (id: string, patch: Partial<Step>) => setSteps((l) => l.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (i: number, d: number) =>
    setSteps((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  return (
    <form
      className="max-w-3xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await savePath({ id: path?.id, name, description, steps });
          if (res.ok) router.push(`/playbook/training/paths/${res.data.id}`);
          else setError(res.error);
        });
      }}
    >
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Card className="space-y-4 p-5">
        <Field label="Name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New barista" autoFocus={!path} required />
        </Field>
        <Field label="Description">
          <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. First two weeks on bar" />
        </Field>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold text-stone-900">Steps</h2>
        <p className="mb-4 text-sm text-stone-500">
          Trainees read each procedure or recipe and mark it learned. Steps that need a
          sign-off only count once a manager has watched them do it.
        </p>
        {steps.length === 0 && <p className="mb-3 text-sm text-stone-400">No steps yet. Add the first below.</p>}
        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-stone-50 p-2.5 ring-1 ring-stone-200">
              <span className="w-6 text-center text-sm text-stone-400">{i + 1}</span>
              {s.kind === "task" ? (
                <input
                  aria-label={`Step ${i + 1} task`}
                  className={cn(inputClass, "min-w-56 flex-1 w-auto!")}
                  value={s.title}
                  onChange={(e) => update(s.id, { title: e.target.value })}
                  placeholder="e.g. Make 5 lattes with latte art"
                />
              ) : (
                <select
                  aria-label={`Step ${i + 1} ${s.kind === "sop" ? "procedure" : "recipe"}`}
                  className={cn(inputClass, "min-w-56 flex-1 w-auto!", !s.refId && "text-stone-400")}
                  value={s.refId ?? ""}
                  onChange={(e) => update(s.id, { refId: e.target.value || null })}
                >
                  <option value="">{s.kind === "sop" ? "Choose a procedure…" : "Choose a recipe…"}</option>
                  {(s.kind === "sop" ? sops.map((x) => ({ id: x.id, label: x.title })) : recipes.map((x) => ({ id: x.id, label: x.name }))).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
              <label className="flex items-center gap-1.5 text-sm text-stone-600">
                <input type="checkbox" checked={s.requiresSignoff} onChange={(e) => update(s.id, { requiresSignoff: e.target.checked })} className="size-4 accent-brand-700" />
                Needs sign-off
              </label>
              <span className="flex">
                <button type="button" aria-label={`Move step ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 disabled:opacity-30">
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" aria-label={`Move step ${i + 1} down`} disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 disabled:opacity-30">
                  <ArrowDown className="size-4" />
                </button>
                <button type="button" aria-label={`Remove step ${i + 1}`} onClick={() => setSteps((l) => l.filter((x) => x.id !== s.id))} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 hover:text-red-600">
                  <Trash2 className="size-4" />
                </button>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => add("sop")}>
            <Plus className="size-4" /> Procedure
          </Button>
          <Button size="sm" onClick={() => add("recipe")}>
            <Plus className="size-4" /> Recipe
          </Button>
          <Button size="sm" onClick={() => add("task")}>
            <Plus className="size-4" /> Hands-on task
          </Button>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Link href={path ? `/playbook/training/paths/${path.id}` : "/playbook/training"} className={buttonClass("ghost")}>
          Cancel
        </Link>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : path ? "Save path" : "Create path"}
        </Button>
      </div>
    </form>
  );
}
