"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useState, useTransition } from "react";
import { Button, Field, inputClass } from "@/components/ui";
import { setupOwner } from "@/lib/auth/actions";
import { TimezoneSelect } from "@/components/timezone-select";

export function SetupForm() {
  const t = useT();
  const [v, setV] = useState({
    shopName: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    name: "",
    email: "",
    password: "",
    pin: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await setupOwner(v);
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Shop name")}>
          <input className={inputClass} value={v.shopName} onChange={set("shopName")} autoFocus required />
        </Field>
        <Field label={t("Timezone")} hint={t("Decides when checklists and orders are due")}>
          <TimezoneSelect value={v.timezone} onChange={(timezone) => setV({ ...v, timezone })} />
        </Field>
      </div>
      <hr className="border-stone-200" />
      <p className="text-sm font-medium text-stone-700"><Tr text={"Your owner account"} /></p>
      <Field label={t("Your name")}>
        <input className={inputClass} value={v.name} onChange={set("name")} autoComplete="name" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Email")}>
          <input className={inputClass} type="email" value={v.email} onChange={set("email")} autoComplete="username" required />
        </Field>
        <Field label={t("Password")} hint={t("At least 10 characters")}>
          <input
            className={inputClass}
            type="password"
            value={v.password}
            onChange={set("password")}
            autoComplete="new-password"
            required
          />
        </Field>
      </div>
      <Field label={t("PIN")} hint={t("4–6 digits, for quick sign-in on the shop tablet")}>
        <input
          className={inputClass}
          inputMode="numeric"
          type="password"
          autoComplete="off"
          value={v.pin}
          onChange={(e) => setV({ ...v, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })}
          required
        />
      </Field>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><Tr text={error} /></p>}
      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
        {pending ? <Tr text={"Setting up…"} /> : <Tr text={"Create shop"} />}
      </Button>
    </form>
  );
}
