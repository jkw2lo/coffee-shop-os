"use client";

import { ArrowRight, BookOpen, HelpCircle, ListChecks, Play, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";

const KEY = "shopos-playbook-howto-hidden";

/**
 * Explains how procedures (the how) and checklists (the when) connect, with
 * an example and a way to try Step through. Hidden once someone says "Got it".
 */
export function PlaybookHowItWorks({
  example,
  canEdit,
}: {
  /** A procedure with steps, to try. */
  example: { id: string; title: string } | null;
  canEdit: boolean;
}) {
  const t = useT();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    // Read after mount so the server and first client render agree.
    const id = setTimeout(() => setHidden(localStorage.getItem(KEY) === "1"), 0);
    return () => clearTimeout(id);
  }, []);
  const hide = (value: boolean) => {
    localStorage.setItem(KEY, value ? "1" : "0");
    setHidden(value);
  };

  if (hidden) {
    return (
      <button type="button" onClick={() => hide(false)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-900">
        <HelpCircle className="size-4" /> {t("How procedures and checklists fit together")}
      </button>
    );
  }

  const steps = [
    {
      icon: BookOpen,
      title: t("1. Write the procedure"),
      body: t("The how: steps, tips, photos and timers. Write it once, e.g. \"Steam wand deep clean\"."),
      link: canEdit ? { href: "/playbook/procedures/new", label: t("New procedure") } : null,
    },
    {
      icon: ListChecks,
      title: t("2. Link it from a checklist"),
      body: t("The when: in a checklist item, pick the procedure under \"Linked procedure\". e.g. Closing → \"Deep clean the steam wand\"."),
      link: canEdit ? { href: "/playbook/checklists", label: t("Edit a checklist") } : null,
    },
    {
      icon: Play,
      title: t("3. Follow it on shift"),
      body: t("When someone runs the checklist, that item shows How to and Step through, so anyone can do it the same way."),
      link: example ? { href: `/guide/${example.id}`, label: t("Try it: {title}", { title: example.title }) } : null,
    },
  ];

  return (
    <section className="mb-6 rounded-xl bg-brand-50/70 p-4 ring-1 ring-brand-100 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 className="font-semibold text-stone-900">{t("How procedures and checklists fit together")}</h2>
        <button type="button" onClick={() => hide(true)} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm text-stone-500 hover:bg-white hover:text-stone-700">
          <X className="size-4" /> {t("Got it")}
        </button>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.title} className="flex flex-col rounded-lg bg-white p-4 ring-1 ring-brand-100">
            <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-brand-100 text-brand-800">
              <s.icon className="size-5" />
            </span>
            <p className="font-medium text-stone-900">{s.title}</p>
            <p className="mt-1 flex-1 text-sm text-stone-600">{s.body}</p>
            {s.link && (
              <Link href={s.link.href} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900">
                {s.link.label} <ArrowRight className="size-4" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
