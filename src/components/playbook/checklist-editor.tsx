"use client";

import { InfoTip } from "@/components/info-tip";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { ArrowDown, ArrowUp, BookOpen, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { WEEKDAYS, type ChecklistItemKind, type Weekday } from "@/db/schema";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { saveChecklist } from "@/lib/playbook/actions";
import type { ChecklistDef, SopOption } from "@/core/playbook/types";
import type { ChecklistInput } from "@/core/playbook/validation";
import { WEEKDAY_LABELS } from "@/core/stock/format";

type Item = {
  id: string;
  label: string;
  kind: ChecklistItemKind;
  unit: string;
  min: string;
  max: string;
  required: boolean;
  sopId: string;
};

const KIND_LABELS: Record<ChecklistItemKind, string> = {
  check: "Tick box",
  temperature: "Temperature",
  number: "Number reading",
  text: "Written note",
};

const uid = () => crypto.randomUUID();
const blank = (): Item => ({
  id: uid(),
  label: "",
  kind: "check",
  unit: "",
  min: "",
  max: "",
  required: true,
  sopId: "",
});

function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function num(s: string): number | null | "bad" {
  if (!s.trim()) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : "bad";
}

export function ChecklistEditor({
  checklist,
  sops,
}: {
  checklist?: ChecklistDef;
  sops: SopOption[];
}) {
  const t = useT();
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
  const router = useRouter();
  const [name, setName] = useState(checklist?.name ?? "");
  const [description, setDescription] = useState(checklist?.description ?? "");
  const [days, setDays] = useState<Weekday[]>(checklist?.days ?? [...WEEKDAYS]);
  const [windowStart, setWindowStart] = useState(checklist?.windowStart ?? "");
  const [windowEnd, setWindowEnd] = useState(checklist?.windowEnd ?? "");
  const [items, setItems] = useState<Item[]>(() =>
    checklist?.items.length
      ? checklist.items.map((i) => ({
          id: i.id,
          label: i.label,
          kind: i.kind,
          unit: i.unit,
          min: i.min?.toString() ?? "",
          max: i.max?.toString() ?? "",
          required: i.required,
          sopId: i.sopId ?? "",
        }))
      : [blank()],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const update = (id: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const out: ChecklistInput["items"] = [];
    for (const [idx, i] of items.filter((x) => x.label.trim()).entries()) {
      const measured = i.kind === "temperature" || i.kind === "number";
      const min = measured ? num(i.min) : null;
      const max = measured ? num(i.max) : null;
      if (min === "bad" || max === "bad") {
        setError(t("Item {n}: limits must be numbers.", { n: idx + 1 }));
        return;
      }
      out.push({
        id: i.id,
        label: i.label,
        kind: i.kind,
        unit: measured ? i.unit : "",
        min,
        max,
        required: i.required,
        sopId: i.sopId || null,
      });
    }
    startTransition(async () => {
      const res = await saveChecklist({
        id: checklist?.id,
        name,
        description,
        days,
        windowStart: windowStart || null,
        windowEnd: windowEnd || null,
        items: out,
      });
      if (res.ok) { setDirty(false); router.push(`/playbook/checklists/${res.data.id}`); }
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
        <div className="space-y-4">
          <Field label={t("Name")}>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("e.g. Opening")}
              autoFocus={!checklist}
              required
            />
          </Field>
          <Field label={t("Description")}>
            <input
              className={inputClass}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("e.g. Before the doors open")}
            />
          </Field>
          <fieldset>
            <legend className="mb-1.5 flex items-center gap-1 text-sm font-medium text-stone-700"><Tr text={"Days"} /><InfoTip id="checklist.schedule" /></legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                    className={cn(
                      "h-9 w-12 rounded-lg text-sm font-medium ring-1 ring-inset",
                      on
                        ? "bg-brand-800 text-white ring-brand-800"
                        : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
                    )}
                  >
                    <Tr text={WEEKDAY_LABELS[d]} />
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
            <Field label={t("Start from")}>
              <input
                type="time"
                className={inputClass}
                value={windowStart}
                onChange={(e) => setWindowStart(e.target.value)}
              />
            </Field>
            <Field label={t("Finish by")}>
              <input
                type="time"
                className={inputClass}
                value={windowEnd}
                onChange={(e) => setWindowEnd(e.target.value)}
              />
            </Field>
          </div>
          <p className="-mt-2 text-xs text-stone-500"><Tr text={"Leave the times empty for a checklist that can be done any time that day. Past “finish by”, it shows as late."} /></p>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Items"} /><InfoTip id="checklist.items" /></h2>
        <p className="text-sm text-stone-500"><Tr text={"Readings outside their limits are flagged, and staff must say what they did about it before signing off."} /></p>
        <p className="mb-4 mt-2 flex items-start gap-2 rounded-lg bg-brand-50/70 px-3 py-2 text-sm text-stone-700 ring-1 ring-brand-100">
          <BookOpen className="mt-0.5 size-4 shrink-0 text-brand-700" />
          <span>
            {sops.length > 0 ? (
              <Tr text={"Pick a procedure under \"Linked procedure\" on any item, and staff can open its steps, or step through it, while they run the checklist."} />
            ) : (
              <>
                <Tr text={"To show staff how to do an item, write a procedure first, then link it here."} />{" "}
                <Link href="/playbook/procedures/new" target="_blank" className="font-medium text-brand-700 hover:underline">
                  <Tr text={"Write a procedure"} />
                </Link>
              </>
            )}
          </span>
        </p>
        <ol className="space-y-3">
          {items.map((item, i) => {
            const measured = item.kind === "temperature" || item.kind === "number";
            return (
              <li key={item.id} className="rounded-lg bg-stone-50 p-3 ring-1 ring-stone-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-sm font-medium text-stone-400">{i + 1}</span>
                  <input
                    aria-label={t("Item {n} label", { n: i + 1 })}
                    className={cn(inputClass, "min-w-48 flex-1 w-auto!")}
                    value={item.label}
                    onChange={(e) => update(item.id, { label: e.target.value })}
                    placeholder={t("e.g. Walk-in fridge temperature")}
                  />
                  <select
                    aria-label={t("Item {n} type", { n: i + 1 })}
                    className={cn(inputClass, "w-40!")}
                    value={item.kind}
                    onChange={(e) => {
                      const kind = e.target.value as ChecklistItemKind;
                      update(item.id, {
                        kind,
                        unit: kind === "temperature" ? "°F" : kind === "number" ? item.unit : "",
                        min: kind === "temperature" && !item.min ? "33" : item.min,
                        max: kind === "temperature" && !item.max ? "41" : item.max,
                      });
                    }}
                  >
                    {Object.entries(KIND_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <div className="ml-auto flex items-center">
                    <button
                      type="button"
                      aria-label={t("Move item {n} up", { n: i + 1 })}
                      disabled={i === 0}
                      onClick={() => setItems((l) => move(l, i, -1))}
                      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 disabled:opacity-30"
                    >
                      <ArrowUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t("Move item {n} down", { n: i + 1 })}
                      disabled={i === items.length - 1}
                      onClick={() => setItems((l) => move(l, i, 1))}
                      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 disabled:opacity-30"
                    >
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t("Remove item {n}", { n: i + 1 })}
                      onClick={() =>
                        setItems((l) => (l.length > 1 ? l.filter((x) => x.id !== item.id) : [blank()]))
                      }
                      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-200 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 pl-8 text-sm">
                  {measured && (
                    <span className="flex items-center gap-1.5 text-stone-600"><Tr text={"OK between"} /><input
                        aria-label={t("Item {n} minimum", { n: i + 1 })}
                        className={cn(inputClass, "w-16! py-1 text-right")}
                        inputMode="decimal"
                        value={item.min}
                        onChange={(e) => update(item.id, { min: e.target.value })}
                      /><Tr text={"and"} /><input
                        aria-label={t("Item {n} maximum", { n: i + 1 })}
                        className={cn(inputClass, "w-16! py-1 text-right")}
                        inputMode="decimal"
                        value={item.max}
                        onChange={(e) => update(item.id, { max: e.target.value })}
                      />
                      <input
                        aria-label={t("Item {n} unit", { n: i + 1 })}
                        className={cn(inputClass, "w-16! py-1")}
                        value={item.unit}
                        placeholder={t("unit")}
                        onChange={(e) => update(item.id, { unit: e.target.value })}
                      />
                    </span>
                  )}
                  <select
                    aria-label={t("Item {n} procedure", { n: i + 1 })}
                    className={cn(inputClass, "w-56! py-1", !item.sopId && "text-stone-400")}
                    value={item.sopId}
                    onChange={(e) => update(item.id, { sopId: e.target.value })}
                  >
                    <option value="">{t("Linked procedure: none")}</option>
                    {sops.map((s) => (
                      <option key={s.id} value={s.id}>{t("How to: {title}", { title: s.title })}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-stone-600">
                    <input
                      type="checkbox"
                      checked={item.required}
                      onChange={(e) => update(item.id, { required: e.target.checked })}
                      className="size-4 accent-brand-700"
                    /><Tr text={"Required"} /></label>
                </div>
              </li>
            );
          })}
        </ol>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3"
          onClick={() => setItems((l) => [...l, blank()])}
        >
          <Plus className="size-4" />{" "}<Tr text={"Add item"} /></Button>
      </Card>

      <div className="flex justify-end gap-2">
        <Link
          href={checklist ? `/playbook/checklists/${checklist.id}` : "/playbook/checklists"}
          className={buttonClass("ghost")}
        ><Tr text={"Cancel"} /></Link>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? <Tr text={"Saving…"} /> : checklist ? <Tr text={"Save checklist"} /> : <Tr text={"Create checklist"} />}
        </Button>
      </div>
    </form>
  );
}
