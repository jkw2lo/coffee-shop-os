"use client";

import { useState, useTransition } from "react";
import { FileArchive } from "lucide-react";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { Button, Field, inputClass } from "@/components/ui";
import { restoreBackup } from "@/lib/data/restore";

/**
 * Brings a shop back from a backup zip. Used on a new device (from Set up)
 * and by the owner (Data → Restore), where it replaces what's there.
 */
export function RestoreForm({ replacing }: { replacing: boolean }) {
  const t = useT();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (!file) return setError("Choose the backup file first.");
        if (replacing && !confirm(t("Replace everything in this shop with the backup? What's here now will be gone."))) return;
        const form = new FormData();
        form.set("backup", file);
        form.set("password", password);
        form.set("pin", pin);
        startTransition(async () => {
          const res = await restoreBackup(form);
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <Field label={t("Backup file")} hint={t("The zip from Data → Download backup, from the full or the offline version.")}>
        <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-sm ring-1 ring-stone-300 ring-inset hover:bg-stone-50">
          <FileArchive className="size-5 shrink-0 text-brand-700" />
          <span className="min-w-0 flex-1 truncate text-stone-700">{file ? file.name : t("Choose a file…")}</span>
          <input
            type="file"
            accept=".zip,.json,application/zip,application/json"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </Field>
      <p className="text-sm text-stone-600">
        <Tr text={"Backups don't include passwords or PINs. Choose new ones for the owner; everyone else gets a new PIN from Settings → Team."} />
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("New owner password")} hint={t("At least 10 characters")}>
          <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </Field>
        <Field label={t("New owner PIN")} hint={t("4–6 digits")}>
          <input
            className={inputClass}
            inputMode="numeric"
            type="password"
            autoComplete="off"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
        </Field>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><Tr text={error} /></p>}
      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
        {pending ? <Tr text={"Restoring…"} /> : <Tr text={"Restore backup"} />}
      </Button>
    </form>
  );
}
