import { getTableName, is } from "drizzle-orm";
import { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { toCsv } from "@/core/data/csv";
import { DATASETS } from "@/lib/data/datasets";
import { makeZip } from "@/lib/data/zip";
import { getMainLocation } from "@/lib/shop";
import { listUploads, readUpload } from "@/lib/uploads/store";
import { noteBackupDownloaded } from "@/lib/data/backup-log";
import { makeShopFile, SHOP_FILE_EXCLUDED, SHOP_FILE_NAME, SHOP_FILE_PHOTOS, SHOP_FILE_VERSION } from "@/core/shop-file";
import pkg from "../../../../package.json";

/**
 * Everything the shop has entered, as one zip: a spreadsheet per dataset, the
 * shop file (every table, readable by the offline edition too) and photos.
 * Owner only. Passwords, PINs and sign-in sessions never leave the server.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !capabilitiesFor(user.role).manageSettings) return new Response("Not found", { status: 404 });
  const shop = await getMainLocation();
  const enc = new TextEncoder();
  const files: { name: string; data: Uint8Array }[] = [];

  for (const d of DATASETS) {
    const rows = await d.load();
    const csv = toCsv(d.columns.map((c) => ({ ...c, header: c.label })), rows, {
      timeZone: shop.timezone,
      yes: "yes",
      no: "no",
    });
    files.push({ name: `spreadsheets/${d.id}.csv`, data: enc.encode(csv) });
  }

  const tables: Record<string, Record<string, unknown>[]> = {};
  const skipTables: readonly string[] = SHOP_FILE_EXCLUDED.tables;
  for (const value of Object.values(schema)) {
    if (!is(value, SQLiteTable)) continue;
    const name = getTableName(value);
    if (skipTables.includes(name)) continue;
    tables[name] = (await db.select().from(value)) as Record<string, unknown>[];
  }

  const photos: string[] = [];
  for (const name of await listUploads()) {
    const photo = await readUpload(name);
    if (!photo) continue;
    photos.push(name);
    files.push({ name: SHOP_FILE_PHOTOS + name, data: new Uint8Array(photo.bytes) });
  }

  const shopFile = makeShopFile({
    exportedAt: new Date().toISOString(),
    exportedBy: { edition: process.env.SHOP_OS_EDITION === "offline" ? "offline" : "full", appVersion: pkg.version },
    shop: { name: shop.name, timezone: shop.timezone, currency: shop.currency },
    tables,
    photos,
  });
  files.push({ name: SHOP_FILE_NAME, data: enc.encode(JSON.stringify(shopFile, null, 2)) });
  files.push({
    name: "README.txt",
    data: enc.encode(
      [
        `Shop OS backup for ${shop.name}`,
        "",
        "spreadsheets/  one CSV per dataset, opens in Excel, Numbers or Google Sheets",
        `shop.json      the shop file (format version ${SHOP_FILE_VERSION}): every table, for moving`,
        "               the shop to another device or to the offline edition",
        "photos/        recipe, procedure and brand photos",
        "",
        "Passwords, PINs and sign-in sessions are not included.",
      ].join("\n"),
    ),
  });

  await noteBackupDownloaded();
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: shop.timezone }).format(new Date());
  return new Response(new Uint8Array(makeZip(files)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="shop-os-backup-${date}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
