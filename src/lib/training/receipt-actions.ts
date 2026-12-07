"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { currentVersion, recordRead, type DocType } from "./receipts";

export async function markRead(docType: DocType, docId: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  const version = await currentVersion(docType, docId);
  if (version === null) return { ok: false, error: "That page no longer exists." };
  await recordRead(user.id, docType, docId, version);
  refresh();
  return { ok: true };
}
