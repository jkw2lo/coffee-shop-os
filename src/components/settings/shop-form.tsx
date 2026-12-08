"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { CurrencySelect } from "@/components/currency-select";
import { LanguagePicker } from "@/components/language-picker";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { TimezoneSelect } from "@/components/timezone-select";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { saveShopSettings } from "@/lib/team/actions";

export function ShopForm({ name, timezone, currency }: { name: string; timezone: string; currency: string }) {
  const t = useT();
  const router = useRouter();
  const [v, setV] = useState({ name, timezone, currency });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Card className="max-w-xl p-5">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await saveShopSettings(v);
            setMessage(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error });
            if (res.ok) router.refresh();
          });
        }}
      >
        <Field label={t("Shop name")}>
          <input className={inputClass} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required />
        </Field>
        <fieldset className="space-y-4 rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200">
          <legend className="-ml-1 px-1 text-sm font-semibold text-stone-900"><Tr text={"Region"} /></legend>
          <p className="-mt-2 text-xs text-stone-500"><Tr text={"Change these if the shop is somewhere else, or you're setting it up for someone in another country. Everything else works the same."} /></p>
          <Field label={t("Timezone")} hint={t("Checklists, counts and order cutoffs follow this clock.")}>
            <TimezoneSelect value={v.timezone} onChange={(timezone) => setV({ ...v, timezone })} />
          </Field>
          <Field label={t("Currency")} hint={t("How prices and costs are shown. Amounts aren't converted.")}>
            <CurrencySelect value={v.currency} onChange={(currency) => setV({ ...v, currency })} />
          </Field>
          <div>
            <p className="mb-1 text-sm font-medium text-stone-700"><Tr text={"Language"} /></p>
            <LanguagePicker />
            <p className="mt-1 text-xs text-stone-500"><Tr text={"Each person picks their own, here, from their menu or on the sign-in screen. The same shop can be used in English and Chinese."} /></p>
          </div>
        </fieldset>
        {message && (
          <p className={message.ok ? "text-sm text-emerald-700" : "text-sm text-red-700"}><Tr text={message.text} /></p>
        )}
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? <Tr text={"Saving…"} /> : <Tr text={"Save"} />}
        </Button>
      </form>
    </Card>
  );
}
