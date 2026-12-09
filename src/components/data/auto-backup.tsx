"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import { setAutoBackup } from "@/lib/data/backup-actions";

/** Data page: the owner's switch for the automatic weekly backup. */
export function AutoBackupToggle({ on }: { on: boolean }) {
  const t = useT();
  const [checked, setChecked] = useState(on);
  const [pending, start] = useTransition();
  return (
    <label className="flex w-full items-center gap-2 text-sm text-stone-700">
      <input
        type="checkbox"
        className="size-4 rounded border-stone-300"
        checked={checked}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setChecked(next);
          start(async () => {
            await setAutoBackup(next);
          });
        }}
      />
      {t("Download a backup automatically every week")}
    </label>
  );
}

/**
 * Today, when the weekly backup is due and the owner turned it on: start the
 * download once. The browser may still ask before saving the file.
 */
export function AutoBackupStarter() {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const today = new Date().toDateString();
    if (sessionStorage.getItem("shopos_auto_backup") === today) return; // one try a day per tab
    sessionStorage.setItem("shopos_auto_backup", today);
    const timer = setTimeout(() => link.current?.click(), 800);
    return () => clearTimeout(timer);
  }, []);
  return <a ref={link} href="/api/backup" hidden aria-hidden tabIndex={-1} />;
}
