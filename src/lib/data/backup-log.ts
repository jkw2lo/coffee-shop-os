import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";

const KEY = "backup.lastAt";

/** When the owner last downloaded a backup, if ever. */
export async function getLastBackupAt(): Promise<Date | null> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, KEY) });
  return typeof row?.value === "string" ? new Date(row.value) : null;
}

export async function noteBackupDownloaded(at = new Date()) {
  const value = at.toISOString();
  await db
    .insert(appSettings)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
}

const AUTO_KEY = "backup.auto";

/** Whether Today downloads the weekly backup by itself (offline edition). */
export async function getAutoBackup(): Promise<boolean> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, AUTO_KEY) });
  return row?.value === true;
}

export async function writeAutoBackup(on: boolean) {
  await db
    .insert(appSettings)
    .values({ key: AUTO_KEY, value: on })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: on } });
}
