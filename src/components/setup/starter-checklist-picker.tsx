"use client";

import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { BookOpen, Check, Thermometer } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, Card, LinkButton, cn } from "@/components/ui";
import { addStarterChecklists } from "@/lib/setup/starter-actions";
import { STARTER_CHECKLISTS } from "@/core/setup/starter-checklists";
import { STARTER_ITEM_PROCEDURE } from "@/core/setup/starter-procedures";

const time = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};

export function StarterChecklistPicker({ existing }: { existing: string[] }) {
  const t = useT();
  const haveSet = new Set(existing.map((n) => n.toLowerCase()));
  const have = { has: (n: string) => haveSet.has(n) || haveSet.has(t(STARTER_CHECKLISTS.find((c) => c.name.toLowerCase() === n)?.name ?? n).toLowerCase()) };
  const [picked, setPicked] = useState<Set<string>>(
    new Set(STARTER_CHECKLISTS.filter((c) => !have.has(c.name.toLowerCase()) && c.name !== "Weekly deep clean").map((c) => c.name)),
  );
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<number | null>(null);

  if (added !== null) {
    return (
      <Card className="p-6 text-center">
        <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-5" />
        </span>
        <p className="font-semibold text-stone-900">{added === 1 ? <Tr text={"Added {added} checklist"} vars={{ added }} /> : <Tr text={"Added {added} checklists"} vars={{ added }} />}
        </p>
        <p className="mt-1 text-sm text-stone-600"><Tr text={"They show up on Today at their times, and items marked with a book link to a step-by-step procedure. Edit the items and times to fit your shop."} /></p>
        <div className="mt-4 flex justify-center gap-2">
          <LinkButton href="/playbook/checklists"><Tr text={"Edit checklists"} /></LinkButton>
          <LinkButton href="/start" variant="primary"><Tr text={"Back to setup"} /></LinkButton>
        </div>
      </Card>
    );
  }

  return (
    <>
      <p className="mb-3 flex items-center gap-1.5 text-sm text-stone-600">
        <BookOpen className="size-4 text-brand-600" />
        <Tr text={"Items with a book come with a step-by-step procedure, linked for you."} />
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {STARTER_CHECKLISTS.map((c) => {
          const already = have.has(c.name.toLowerCase());
          const on = picked.has(c.name);
          return (
            <label
              key={c.name}
              className={cn(
                "flex cursor-pointer flex-col rounded-xl bg-white p-4 ring-1",
                already ? "cursor-default bg-stone-50 ring-stone-200" : on ? "ring-2 ring-brand-600" : "ring-stone-200",
              )}
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-800"
                  checked={on || already}
                  disabled={already}
                  onChange={() =>
                    setPicked((s) => {
                      const n = new Set(s);
                      if (n.has(c.name)) n.delete(c.name);
                      else n.add(c.name);
                      return n;
                    })
                  }
                />
                <span className="font-semibold text-stone-900">{t(c.name)}</span>
                {already && <Badge><Tr text={"Already added"} /></Badge>}
              </span>
              <span className="mt-1 text-sm text-stone-500">
                {t(c.description)}
                {c.windowStart && c.windowEnd && ` ${time(c.windowStart)}–${time(c.windowEnd)}.`}
                {c.days && <Tr text={" Mondays."} />}
              </span>
              <ul className="mt-3 space-y-1 text-sm text-stone-700">
                {c.items.map((i) => (
                  <li key={i.label} className="flex items-start gap-2">
                    {i.kind === "temperature" ? (
                      <Thermometer className="mt-0.5 size-3.5 shrink-0 text-stone-400" />
                    ) : (
                      <span className="mt-1.5 size-2 shrink-0 rounded-sm ring-1 ring-stone-400" />
                    )}
                    <span>
                      {t(i.label)}
                      {STARTER_ITEM_PROCEDURE[i.label] && (
                        <BookOpen className="ml-1.5 inline size-3.5 text-brand-600" aria-label={t("Comes with a procedure")} />
                      )}
                      {i.min != null && i.max != null && (
                        <span className="text-stone-400">
                          {" "}
                          ({i.min}–{i.max} {i.unit})
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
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
              const res = await addStarterChecklists([...picked]);
              if (res.ok) setAdded(res.data.added);
              else setError(res.error);
            })
          }
        >
          {pending ? <Tr text={"Adding…"} /> : t(picked.size === 1 ? "Add {n} checklist" : "Add {n} checklists", { n: picked.size })}
        </Button>
      </div>
    </>
  );
}
