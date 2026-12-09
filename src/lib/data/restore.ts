"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { hashSecret } from "@/lib/auth/secrets";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { createSession, getSessionUser } from "@/lib/auth/session";
import { setCurrency } from "@/core/currency";
import { unzip } from "@/core/sales/read-file";
import { readShopFile, SHOP_FILE_NAME, SHOP_FILE_PHOTOS, type ShopFile } from "@/core/shop-file";
import { replaceShop } from "@/lib/data/replace-shop";
import { LOCATIONS_TAG } from "@/lib/tags";
import { isUploadName, putUpload } from "@/lib/uploads/store";

type ActionResult = { ok: true } | { ok: false; error: string };

const credentials = z.object({
  password: z.string().min(10, "Use at least 10 characters").max(200),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits"),
});

async function readBackup(file: File): Promise<{ shop: ShopFile; photos: Map<string, () => Promise<Uint8Array>> } | string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let json: string | null = null;
  let photos = new Map<string, () => Promise<Uint8Array>>();
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    try {
      const files = await unzip(bytes);
      const entry = [...files.keys()].find((n) => n === SHOP_FILE_NAME || n.endsWith(`/${SHOP_FILE_NAME}`));
      if (!entry) return "That zip has no shop file in it. Use a backup from Data → Download backup.";
      const prefix = entry.slice(0, entry.length - SHOP_FILE_NAME.length);
      json = new TextDecoder().decode(await files.get(entry)!());
      photos = new Map(
        [...files].filter(([n]) => n.startsWith(prefix + SHOP_FILE_PHOTOS)).map(([n, read]) => [n.slice((prefix + SHOP_FILE_PHOTOS).length), read]),
      );
    } catch {
      return "That backup couldn't be opened. Try downloading it again.";
    }
  } else {
    json = new TextDecoder().decode(bytes);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return "That isn't a Shop OS backup. Use the zip from Data → Download backup.";
  }
  const read = readShopFile(raw);
  return read.ok ? { shop: read.file, photos } : read.error;
}

/**
 * Replaces this shop with a backup (the zip from "Download backup", or its
 * shop.json). Backups carry no passwords or PINs, so the owner sets new ones
 * here and is signed in; everyone else gets a new PIN from Settings → Team.
 * Allowed on a device with no shop yet, or for the owner.
 */
export async function restoreBackup(form: FormData): Promise<ActionResult> {
  const anyone = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (anyone.length) {
    const user = await getSessionUser();
    if (!user || !capabilitiesFor(user.role).manageSettings) return { ok: false, error: "Only the owner can restore a backup." };
  }
  const file = form.get("backup");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose the backup file first." };
  const creds = credentials.safeParse({ password: form.get("password"), pin: form.get("pin") });
  if (!creds.success) return { ok: false, error: creds.error.issues[0]?.message ?? "Check the form." };

  const backup = await readBackup(file);
  if (typeof backup === "string") return { ok: false, error: backup };
  const { shop, photos } = backup;
  const owner = (shop.tables.users ?? []).find((u) => u.role === "owner" && u.active !== false);
  if (!owner || typeof owner.id !== "string") return { ok: false, error: "That backup has no owner account to restore." };

  const passwordHash = await hashSecret(creds.data.password);
  const pinHash = await hashSecret(creds.data.pin);

  await replaceShop(shop, [{ userId: owner.id, passwordHash, pinHash, pinLength: creds.data.pin.length }]);

  for (const [name, read] of photos) {
    if (isUploadName(name) && shop.photos.includes(name)) await putUpload(name, await read());
  }

  setCurrency(shop.shop.currency);
  updateTag(LOCATIONS_TAG);
  await createSession(owner.id, "password");
  redirect("/");
}
