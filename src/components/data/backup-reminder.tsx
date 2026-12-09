import { min } from "drizzle-orm";
import { Archive, Download } from "lucide-react";
import { connection } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getT } from "@/i18n/server";
import { nowMs } from "@/core/timeclock/hours";
import { getAutoBackup, getLastBackupAt } from "@/lib/data/backup-log";
import { isSampleShop } from "@/lib/data/sample-state";
import { AutoBackupStarter } from "./auto-backup";

const DAY = 24 * 60 * 60 * 1000;
/** Ask for a backup once the last one is this old. */
export const BACKUP_EVERY_DAYS = 7;
/** A brand-new shop isn't nagged until it has this many days of work in it. */
const GRACE_DAYS = 3;

/**
 * Today's nudge to download a backup. Only in the offline edition, where the
 * shop's data lives on this one device and nowhere else. Owner only.
 */
export async function BackupReminder() {
  if (process.env.SHOP_OS_EDITION !== "offline") return null;
  await connection();
  if (await isSampleShop()) return null; // nothing worth keeping yet
  const [last, auto, [{ since }], t] = await Promise.all([
    getLastBackupAt(),
    getAutoBackup(),
    db.select({ since: min(users.createdAt) }).from(users),
    getT(),
  ]);
  const now = nowMs();
  if (last && now - last.getTime() < BACKUP_EVERY_DAYS * DAY) return null;
  if (!last && (!since || now - since.getTime() < GRACE_DAYS * DAY)) return null;
  const days = last ? Math.floor((now - last.getTime()) / DAY) : null;

  return (
    <section className="mb-8 rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
          <Archive className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">{auto ? t("Downloading this week's backup") : t("Time for a backup")}</h2>
          <p className="text-sm text-stone-700">
            {days === null
              ? t("You haven't downloaded a backup yet.")
              : t("Your last backup was {n} days ago.", { n: days })}{" "}
            {t("Everything is saved only on this device, so keep a copy somewhere else in case it's lost or the browser is cleared.")}
          </p>
        </div>
        <a
          href="/api/backup"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-800 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-900"
        >
          <Download className="size-4" /> {t("Download backup")}
        </a>
      </div>
      {auto && <AutoBackupStarter />}
    </section>
  );
}
