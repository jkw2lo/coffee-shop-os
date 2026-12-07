"use client";

import { Sparkles } from "lucide-react";
import { useTransition } from "react";
import { useT } from "@/i18n/client";
import { signOut } from "@/lib/auth/actions";

/** A slim strip across the top of the demo site. */
export function DemoBar() {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <div className="relative z-40 flex items-center justify-center gap-3 bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-950 sm:text-sm lg:pl-64">
      <Sparkles className="hidden size-4 shrink-0 sm:block" />
      <span>{t("Demo with a sample coffee shop. Look around and try things; the data resets regularly.")}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => signOut())}
        className="shrink-0 rounded-md bg-white/70 px-2 py-0.5 font-medium ring-1 ring-amber-300 hover:bg-white"
      >
        {t("Switch person")}
      </button>
    </div>
  );
}
