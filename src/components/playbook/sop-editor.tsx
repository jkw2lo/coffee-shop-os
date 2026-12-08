"use client";

import { InfoTip } from "@/components/info-tip";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { ArrowDown, ArrowUp, Plus, Timer, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { saveSop } from "@/lib/playbook/actions";
import type { SopDetail } from "@/core/playbook/types";
import { PhotoField } from "@/components/photo-field";
import { formatTimer, parseTimerInput, suggestTimer } from "@/core/playbook/timer";

type Step = { id: string; text: string; note: string; showNote: boolean; photo: string | null; timerSeconds: number | null };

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
  const t = useT();
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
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
      : [{ id: uid(), text: "", note: "", showNote: false, photo: null, timerSeconds: null }],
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
          .map((s) => ({ id: s.id, text: s.text, note: s.showNote ? s.note : "", photo: s.photo, timerSeconds: s.timerSeconds })),
      });
      if (res.ok) { setDirty(false); router.push(`/playbook/procedures/${res.data.id}`); }
      else setError(res.error);
    });
  }

  return (
    <form onInput={() => setDirty(true)} onClickCapture={(e) => (e.target as HTMLElement).closest("button[type=button]") && setDirty(true)} onSubmit={submit} className="max-w-3xl space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <Tr text={error} />
        </p>
      )}
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Title")} className="sm:col-span-2">
            <input
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("e.g. Backflushing the espresso machine")}
              autoFocus={!sop}
              required
            />
          </Field>
          <Field label={t("Category")} hint={t("e.g. Opening, Closing, Cleaning, Food safety")}>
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
          <Field label={t("Status")}>
            <select
              className={inputClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "draft")}
            >
              <option value="active">{t("Published: visible to staff")}</option>
              <option value="draft">{t("Draft")}</option>
            </select>
          </Field>
          <Field label={t("Summary")} hint={t("When and why to do this")} className="sm:col-span-2">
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
        <h2 className="mb-4 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Steps"} /><InfoTip id="sop.steps" /></h2>
        <ol className="space-y-4">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-start gap-3">
              <span className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                {i + 1}
              </span>
              <div className="flex-1 space-y-2">
                <textarea
                  aria-label={t("Step {n}", { n: i + 1 })}
                  className={cn(inputClass, "min-h-11")}
                  rows={1}
                  value={s.text}
                  onChange={(e) => updateStep(s.id, { text: e.target.value })}
                />
                <PhotoField
                  label={t("Step {n} photo", { n: i + 1 })}
                  value={s.photo}
                  onChange={(photo) => updateStep(s.id, { photo })}
                />
                <StepTimerField
                  label={t("Step {n} timer", { n: i + 1 })}
                  value={s.timerSeconds}
                  suggested={suggestTimer(s.text)}
                  onChange={(timerSeconds) => updateStep(s.id, { timerSeconds })}
                />
                {s.showNote ? (
                  <input
                    aria-label={t("Step {n} tip or warning", { n: i + 1 })}
                    className={cn(inputClass, "bg-amber-50/60")}
                    value={s.note}
                    onChange={(e) => updateStep(s.id, { note: e.target.value })}
                    placeholder={t("Tip or warning, e.g. Never spray water near the grinder")}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => updateStep(s.id, { showNote: true })}
                    className="text-xs font-medium text-brand-700 hover:text-brand-900"
                  ><Tr text={"+ Add a tip or warning"} /></button>
                )}
              </div>
              <div className="flex shrink-0 items-center pt-1">
                <button
                  type="button"
                  aria-label={t("Move step {n} up", { n: i + 1 })}
                  disabled={i === 0}
                  onClick={() => setSteps((l) => move(l, i, -1))}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={t("Move step {n} down", { n: i + 1 })}
                  disabled={i === steps.length - 1}
                  onClick={() => setSteps((l) => move(l, i, 1))}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={t("Remove step {n}", { n: i + 1 })}
                  onClick={() =>
                    setSteps((l) =>
                      l.length > 1
                        ? l.filter((x) => x.id !== s.id)
                        : [{ id: uid(), text: "", note: "", showNote: false, photo: null, timerSeconds: null }],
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
            setSteps((l) => [...l, { id: uid(), text: "", note: "", showNote: false, photo: null, timerSeconds: null }])
          }
        >
          <Plus className="size-4" />{" "}<Tr text={"Add step"} /></Button>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {sop && (
          <input
            aria-label={t("What changed")}
            className={cn(inputClass, "sm:max-w-md")}
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder={t("What changed? e.g. Added the weekly soak")}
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
              /><Tr text={"Ask the team to read this change"} /></label>
        )}
        <div className="flex gap-2 sm:ml-auto">
          <Link
            href={sop ? `/playbook/procedures/${sop.id}` : "/playbook/procedures"}
            className={buttonClass("ghost")}
          ><Tr text={"Cancel"} /></Link>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? <Tr text={"Saving…"} /> : sop ? <Tr text={"Save changes"} /> : <Tr text={"Create procedure"} />}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Optional countdown for a step, with a suggestion when the text mentions a wait. */
function StepTimerField({
  label,
  value,
  suggested,
  onChange,
}: {
  label: string;
  value: number | null;
  suggested: number | null;
  onChange: (seconds: number | null) => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value === null ? "" : formatTimer(value));
  const [open, setOpen] = useState(value !== null);
  const [bad, setBad] = useState(false);

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-900"
        >
          <Timer className="size-3.5" /> {t("+ Add a timer")}
        </button>
        {suggested !== null && (
          <button
            type="button"
            onClick={() => {
              setDraft(formatTimer(suggested));
              setOpen(true);
              onChange(suggested);
            }}
            className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
          >
            {t("Use a {time} timer", { time: formatTimer(suggested) })}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Timer className="size-4 shrink-0 text-brand-700" />
      <input
        aria-label={label}
        className={cn(inputClass, "w-28", bad && "ring-red-400")}
        value={draft}
        placeholder="5:00"
        inputMode="numeric"
        onChange={(e) => {
          setDraft(e.target.value);
          const secs = parseTimerInput(e.target.value);
          setBad(e.target.value.trim() !== "" && (secs === null || secs < 5));
          if (secs !== null && secs >= 5) onChange(secs);
        }}
      />
      <span className="text-xs text-stone-500">{bad ? t("Use minutes:seconds, e.g. 2:30") : t("minutes:seconds")}</span>
      <button
        type="button"
        aria-label={t("Remove timer")}
        onClick={() => {
          setOpen(false);
          setDraft("");
          setBad(false);
          onChange(null);
        }}
        className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-red-600"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
