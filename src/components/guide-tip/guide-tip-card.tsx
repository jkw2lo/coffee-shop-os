"use client";

import { Lightbulb, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Mascot } from "@/components/mascot/mascot";
import { Button, cn } from "@/components/ui";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { TIP_SEEN_PREFIX, TIPS_OFF_KEY } from "@/core/guide-tips";
import type { MascotSettings } from "@/core/mascot";

/** Brings something on the page into view and makes it glow for a moment. */
export function highlight(selector: string) {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove("guide-glow");
  void el.offsetWidth; // restart the animation
  el.classList.add("guide-glow");
  setTimeout(() => el.classList.remove("guide-glow"), 2600);
  return true;
}

function seen(id: string) {
  try {
    return !!localStorage.getItem(TIPS_OFF_KEY) || !!localStorage.getItem(TIP_SEEN_PREFIX + id);
  } catch {
    return true;
  }
}

function remember(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Private browsing: the tip just shows again next time.
  }
}

export function GuideTipCard({
  id,
  title,
  body,
  target,
  mascot,
}: {
  id: string;
  title: string;
  body: string;
  target?: string;
  mascot: MascotSettings | null;
}) {
  const t = useT();
  const [state, setState] = useState<"hidden" | "in" | "out">("hidden");
  const [canShow, setCanShow] = useState(false);

  useEffect(() => {
    if (seen(id)) return;
    // Let the page settle first, so the tip doesn't fight with it for attention.
    const timer = setTimeout(() => {
      setCanShow(!!target && !!document.querySelector(target));
      setState("in");
    }, 900);
    return () => clearTimeout(timer);
  }, [id, target]);

  if (state === "hidden") return null;

  const close = (key = TIP_SEEN_PREFIX + id) => {
    remember(TIP_SEEN_PREFIX + id);
    if (key !== TIP_SEEN_PREFIX + id) remember(key);
    setState("out");
    setTimeout(() => setState("hidden"), 200);
  };

  return (
    <aside
      role="status"
      aria-label={t("Tip")}
      className={cn(
        "fixed right-3 bottom-24 z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl bg-white p-4 shadow-xl ring-1 ring-brand-200 transition duration-200 sm:right-5 lg:bottom-6 print:hidden",
        state === "in" ? "translate-y-0 opacity-100 starting:translate-y-3 starting:opacity-0" : "translate-y-3 opacity-0",
      )}
    >
      <button
        type="button"
        onClick={() => close()}
        aria-label={t("Close")}
        className="absolute top-2 right-2 rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
      >
        <X className="size-4" />
      </button>
      <div className="flex gap-3 pr-5">
        {mascot ? (
          <Mascot settings={mascot} mood="cheer" animated className="size-14 shrink-0" title={mascot.name} />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Lightbulb className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-brand-700">{mascot ? t("Tip from {name}", { name: mascot.name }) : t("Tip")}</p>
          <p className="font-semibold text-stone-900">{title}</p>
          <p className="mt-1 text-sm text-stone-600">{body}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => close(TIPS_OFF_KEY)}
          className="mr-auto text-xs text-stone-500 underline-offset-2 hover:text-stone-700 hover:underline"
        >
          <Tr text={"No more tips"} />
        </button>
        {canShow && target && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              highlight(target);
              close();
            }}
          >
            <Tr text={"Show me"} />
          </Button>
        )}
        <Button size="sm" variant="primary" onClick={() => close()}>
          <Tr text={"Got it"} />
        </Button>
      </div>
    </aside>
  );
}

/** Clears remembered tips so they show again, page by page. */
export function ResetTipsButton() {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="secondary"
      disabled={done}
      onClick={() => {
        try {
          for (const key of Object.keys(localStorage)) if (key.startsWith(TIP_SEEN_PREFIX) || key === TIPS_OFF_KEY) localStorage.removeItem(key);
        } catch {}
        setDone(true);
      }}
    >
      <Lightbulb className="size-4" /> {done ? <Tr text={"Tips will show again"} /> : <Tr text={"Show page tips again"} />}
    </Button>
  );
}
