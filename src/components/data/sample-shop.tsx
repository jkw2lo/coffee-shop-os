"use client";

import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import { clearSampleShop, loadSampleShop } from "@/lib/data/sample";

/** Setup screen: fill this device with the sample shop instead. */
export function TrySampleButton() {
  const t = useT();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await loadSampleShop(Intl.DateTimeFormat().resolvedOptions().timeZone);
            if (res && !res.ok) setError(t(res.error));
          })
        }
        className="font-medium text-brand-700 underline underline-offset-2 disabled:opacity-60"
      >
        {pending ? t("Setting up the sample shop…") : t("Try it with sample data")}
      </button>
      {error && <span className="mt-1 block text-red-700">{error}</span>}
    </span>
  );
}

/** Today, in the sample shop: the owner's way out. */
export function StartRealShopButton() {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(t("This deletes the sample shop from this device and starts setup. Continue?"))) return;
        start(async () => {
          await clearSampleShop();
        });
      }}
      className="inline-flex h-10 shrink-0 items-center rounded-lg bg-brand-800 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-900 disabled:opacity-60"
    >
      {t("Start my real shop")}
    </button>
  );
}
