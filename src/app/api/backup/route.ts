import { getTableName, is } from "drizzle-orm";
import { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { toCsv } from "@/lib/data/csv";
import { DATASETS } from "@/lib/data/datasets";
import { makeZip } from "@/lib/data/zip";
import { getMainLocation } from "@/lib/shop";

/** Never leaves the server: sign-in secrets and live sessions. */
const SKIP_TABLES = new Set(["sessions"]);
const SECRET_COLUMNS = new Set(["passwordHash", "pinHash", "pinLength", "failedAttempts", "lockedUntil"]);

/**
 * Everything the shop has entered, as one zip: a spreadsheet per dataset plus
 * every table as JSON. Owner only. Photos and uploaded files aren't included.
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

  const tables: Record<string, unknown[]> = {};
  for (const value of Object.values(schema)) {
    if (!is(value, SQLiteTable)) continue;
    const name = getTableName(value);
    if (SKIP_TABLES.has(name)) continue;
    const rows = (await db.select().from(value)) as Record<string, unknown>[];
    tables[name] = rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !SECRET_COLUMNS.has(k))));
  }
  files.push({
    name: "data.json",
    data: enc.encode(JSON.stringify({ exportedAt: new Date().toISOString(), shop: shop.name, tables }, null, 2)),
  });
  files.push({
    name: "README.txt",
    data: enc.encode(
      [
        `Shop OS backup for ${shop.name}`,
        "",
        "spreadsheets/  one CSV per dataset, opens in Excel, Numbers or Google Sheets",
        "data.json      every table as it is stored, for moving to another system",
        "",
        "Passwords, PINs and sign-in sessions are not included.",
        "Photos and uploaded files are not included.",
      ].join("\n"),
    ),
  });

  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: shop.timezone }).format(new Date());
  return new Response(new Uint8Array(makeZip(files)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="shop-os-backup-${date}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
