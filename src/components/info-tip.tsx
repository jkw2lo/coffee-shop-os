"use client";

import { Info } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { HELP, type HelpId } from "@/core/help";

/**
 * A small (i) that explains a section or feature. Opens on hover or focus,
 * and on tap for touch screens; Escape or tapping elsewhere closes it.
 */
export function InfoTip({ id, className }: { id: HelpId; className?: string }) {
  const t = useT();
  const help = { title: t(HELP[id].title), body: t(HELP[id].body) };
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function show() {
    // Keep the bubble on screen: open leftwards near the right edge.
    const rect = ref.current?.getBoundingClientRect();
    setAlignRight(!!rect && rect.left > window.innerWidth - 300);
    setOpen(true);
  }

  return (
    <span
      ref={ref}
      className={cn("relative inline-flex align-middle print:hidden", className)}
      onMouseEnter={show}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={t("About {title}", { title: help.title })}
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onFocus={show}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (open) setOpen(false);
          else show();
        }}
        className="flex size-5 items-center justify-center rounded-full text-stone-400 hover:text-brand-700 focus-visible:text-brand-700"
      >
        <Info className="size-4" />
      </button>
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className={cn(
            "absolute top-full z-50 mt-1.5 w-72 rounded-xl bg-stone-900 px-3.5 py-3 text-left text-sm leading-snug font-normal tracking-normal text-stone-100 normal-case shadow-xl",
            alignRight ? "right-0" : "left-0",
          )}
        >
          <span className="mb-0.5 block font-semibold text-white">{help.title}</span>
          {help.body}
        </span>
      )}
    </span>
  );
}
