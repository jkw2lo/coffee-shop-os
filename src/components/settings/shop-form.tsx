"use client";

import { useState, useTransition } from "react";
import { TimezoneSelect } from "@/components/timezone-select";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { saveShopSettings } from "@/lib/team/actions";

export function ShopForm({ name, timezone }: { name: string; timezone: string }) {
  const [v, setV] = useState({ name, timezone });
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
          });
        }}
      >
        <Field label="Shop name">
          <input className={inputClass} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required />
        </Field>
        <Field label="Timezone" hint="Checklists, counts and order cutoffs follow this clock.">
          <TimezoneSelect value={v.timezone} onChange={(timezone) => setV({ ...v, timezone })} />
        </Field>
        {message && (
          <p className={message.ok ? "text-sm text-emerald-700" : "text-sm text-red-700"}>{message.text}</p>
        )}
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
    </Card>
  );
}
