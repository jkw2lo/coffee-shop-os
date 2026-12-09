"use server";

import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { writeAutoBackup } from "@/lib/data/backup-log";

/** Owner only: turn the automatic weekly backup on or off. */
export async function setAutoBackup(on: boolean): Promise<{ ok: boolean }> {
  const user = await getSessionUser();
  if (!user || !capabilitiesFor(user.role).manageSettings) return { ok: false };
  await writeAutoBackup(on);
  return { ok: true };
}
