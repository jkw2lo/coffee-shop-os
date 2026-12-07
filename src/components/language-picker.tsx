"use client";

import { Tr } from "@/components/tr";
import { Languages } from "lucide-react";
import { useTransition } from "react";
import { cn } from "@/components/ui";
import { setLocale } from "@/i18n/actions";
import { useLocale } from "@/i18n/client";
import { LOCALE_LABELS, LOCALES } from "@/i18n/config";

/** Switches the app's language for this person (or this device when signed out). */
export function LanguagePicker({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  return (
    <div className={cn("flex items-center gap-1.5", className)} aria-busy={pending}>
      <Languages className={cn("size-4", tone === "dark" ? "text-brand-200/70" : "text-stone-400")} aria-hidden />
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          disabled={pending}
          onClick={() => startTransition(async () => void (await setLocale(l)))}
          className={cn(
            "rounded-md px-2 py-1 text-sm",
            locale === l
              ? tone === "dark"
                ? "bg-white/15 font-medium text-white"
                : "bg-stone-900 font-medium text-white"
              : tone === "dark"
                ? "text-brand-100/75 hover:bg-white/10"
                : "text-stone-600 hover:bg-stone-100",
          )}
        >
          <Tr text={LOCALE_LABELS[l]} />
        </button>
      ))}
    </div>
  );
}
