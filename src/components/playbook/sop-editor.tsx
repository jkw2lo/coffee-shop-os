"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { saveSop } from "@/lib/playbook/actions";
import type { SopDetail } from "@/lib/playbook/types";
import { PhotoField } from "@/components/photo-field";

type Step = { id: string; text: string; note: string; showNote: boolean; photo: string | null };

const uid = () => crypto.randomUUID();

function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function SopEditor({
  sop,
  categories,
}: {
  sop?: SopDetail;
  categories: string[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(sop?.title ?? "");
  const [category, setCategory] = useState(sop?.category ?? "");
  const [summary, setSummary] = useState(sop?.summary ?? "");
  const [status, setStatus] = useState<"active" | "draft">(
    sop?.status === "draft" ? "draft" : "active",
  );
  const [changeNote, setChangeNote] = useState("");
  const [notify, setNotify] = useState(!!sop);
  const [steps, setSteps] = useState<Step[]>(() =>
    sop?.steps.length
      ? sop.steps.map((s) => ({ ...s, showNote: !!s.note }))
      : [{ id: uid(), text: "", note: "", showNote: false, photo: null }],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const updateStep = (id: string, patch: Partial<Step>) =>
    setSteps((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveSop({
        id: sop?.id,
        title,
        category,
        summary,
        status,
        changeNote,
        notify,
        steps: steps
          .filter((s) => s.text.trim())
          .map((s) => ({ id: s.id, text: s.text, note: s.showNote ? s.note : "", photo: s.photo })),
      });
      if (res.ok) router.push(`/playbook/procedures/${res.data.id}`);
      else setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" className="sm:col-span-2">
            <input
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Backflushing the espresso machine"
              autoFocus={!sop}
              required
            />
          </Field>
          <Field label="Category" hint="e.g. Opening, Closing, Cleaning, Food safety">
            <input
              className={inputClass}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              list="sop-categories"
            />
            <datalist id="sop-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Status">
            <select
              className={inputClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "draft")}
            >
              <option value="active">Published: visible to staff</option>
              <option value="draft">Draft</option>
            </select>
          </Field>
          <Field label="Summary" hint="When and why to do this" className="sm:col-span-2">
            <textarea
              className={cn(inputClass, "min-h-16")}
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-semibold text-stone-900">Steps</h2>
        <ol className="space-y-4">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-start gap-3">
              <span className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                {i + 1}
              </span>
              <div className="flex-1 space-y-2">
                <textarea
                  aria-label={`Step ${i + 1}`}
                  className={cn(inputClass, "min-h-11")}
                  rows={1}
                  value={s.text}
                  onChange={(e) => updateStep(s.id, { text: e.target.value })}
                />
                <PhotoField
                  label={`Step ${i + 1} photo`}
                  value={s.photo}
                  onChange={(photo) => updateStep(s.id, { photo })}
                />
                {s.showNote ? (
                  <input
                    aria-label={`Step ${i + 1} tip or warning`}
                    className={cn(inputClass, "bg-amber-50/60")}
                    value={s.note}
                    onChange={(e) => updateStep(s.id, { note: e.target.value })}
                    placeholder="Tip or warning, e.g. Never spray water near the grinder"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => updateStep(s.id, { showNote: true })}
                    className="text-xs font-medium text-brand-700 hover:text-brand-900"
                  >
                    + Add a tip or warning
                  </button>
                )}
              </div>
              <div className="flex shrink-0 items-center pt-1">
                <button
                  type="button"
                  aria-label={`Move step ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => setSteps((l) => move(l, i, -1))}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move step ${i + 1} down`}
                  disabled={i === steps.length - 1}
                  onClick={() => setSteps((l) => move(l, i, 1))}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() =>
                    setSteps((l) =>
                      l.length > 1
                        ? l.filter((x) => x.id !== s.id)
                        : [{ id: uid(), text: "", note: "", showNote: false, photo: null }],
                    )
                  }
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3"
          onClick={() =>
            setSteps((l) => [...l, { id: uid(), text: "", note: "", showNote: false, photo: null }])
          }
        >
          <Plus className="size-4" /> Add step
        </Button>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {sop && (
          <input
            aria-label="What changed"
            className={cn(inputClass, "sm:max-w-md")}
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="What changed? e.g. Added the weekly soak"
            maxLength={300}
          />
        )}
        {sop && (
          <label className="flex shrink-0 items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={notify}
                onChange={(e) => setNotify(e.target.checked)}
                className="size-4 accent-brand-700"
              />
              Ask the team to read this change
            </label>
        )}
        <div className="flex gap-2 sm:ml-auto">
          <Link
            href={sop ? `/playbook/procedures/${sop.id}` : "/playbook/procedures"}
            className={buttonClass("ghost")}
          >
            Cancel
          </Link>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : sop ? "Save changes" : "Create procedure"}
          </Button>
        </div>
      </div>
    </form>
  );
}
