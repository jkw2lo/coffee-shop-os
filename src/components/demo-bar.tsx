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
    // Starts beside the sidebar on wide screens so it never covers the logo.
    <div className="flex items-center justify-between gap-3 bg-amber-100 px-4 py-1.5 text-xs text-amber-950 sm:justify-center sm:text-sm lg:ml-60">
      <span className="flex min-w-0 items-center gap-2">
        <Sparkles className="size-4 shrink-0" />
        <span className="truncate sm:hidden">{t("Demo · sample data")}</span>
        <span className="hidden truncate sm:inline">
          {t("Demo with a sample coffee shop. Look around and try things; the data resets regularly.")}
        </span>
      </span>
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
