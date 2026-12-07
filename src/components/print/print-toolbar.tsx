"use client";

import { ArrowLeft, Printer } from "lucide-react";
import { useT } from "@/i18n/client";

/** Print and Back buttons, hidden when printing. */
export function PrintToolbar({ title, note }: { title: string; note?: string }) {
  const t = useT();
  return (
    <div className="sticky top-0 z-10 mb-6 flex flex-wrap items-center gap-3 border-b border-stone-200 bg-white/95 px-6 py-3 backdrop-blur print:hidden">
      <button
        type="button"
        onClick={() => (history.length > 1 ? history.back() : window.close())}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-stone-600 hover:bg-stone-100"
      >
        <ArrowLeft className="size-4" /> {t("Back")}
      </button>
      <p className="flex-1 font-semibold text-stone-900">{title}</p>
      {note && <p className="text-sm text-stone-500">{note}</p>}
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-800 px-4 text-sm font-medium text-white hover:bg-brand-900"
      >
        <Printer className="size-4" /> {t("Print or save as PDF")}
      </button>
    </div>
  );
}
