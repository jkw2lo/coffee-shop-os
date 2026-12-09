/**
 * The shop file: one shop's data in a form both editions can read, so a shop
 * set up in the full version can move to the offline edition and back.
 * See docs/shop-file.md for the full description.
 *
 * Versioning: adding a table or column keeps the version; readers ignore what
 * they don't know and fill defaults for what's missing. Renaming or removing
 * something, or changing what a value means, raises SHOP_FILE_VERSION.
 */
import { z } from "zod";

export const SHOP_FILE_FORMAT = "shop-os/shop-file";
export const SHOP_FILE_VERSION = 1;
/** Inside a backup zip. */
export const SHOP_FILE_NAME = "shop.json";
export const SHOP_FILE_PHOTOS = "photos/";

/** Left out on purpose: sign-in secrets and live sessions never leave a device. */
export const SHOP_FILE_EXCLUDED = {
  tables: ["sessions"],
  columns: ["passwordHash", "pinHash", "pinLength", "failedAttempts", "lockedUntil"],
  /** Secrets inside app_settings values: setting key → fields left out (the AI helper's API key). */
  settings: { ai: ["apiKey"] },
} as const;

/** An app_settings row with any secret fields of its value left out. */
function withoutSettingSecrets(row: Record<string, unknown>): Record<string, unknown> {
  const secret = (SHOP_FILE_EXCLUDED.settings as Record<string, readonly string[]>)[String(row.key)];
  if (!secret || !row.value || typeof row.value !== "object") return row;
  return { ...row, value: Object.fromEntries(Object.entries(row.value).filter(([k]) => !secret.includes(k))) };
}

export type ShopFileValue = string | number | boolean | null | ShopFileValue[] | { [key: string]: ShopFileValue };
export type ShopFileRow = Record<string, ShopFileValue>;

export type ShopFile = {
  format: typeof SHOP_FILE_FORMAT;
  version: number;
  exportedAt: string;
  /** Which edition wrote it, e.g. "full 1.0" or "offline 0.1". */
  exportedBy: { edition: "full" | "offline"; appVersion: string };
  shop: { name: string; timezone: string; currency: string };
  /** Table name → rows, keyed by column name as in src/db/schema.ts. */
  tables: Record<string, ShopFileRow[]>;
  /** Photo file names stored under photos/ in the same zip. */
  photos: string[];
};

/** Dates become milliseconds since 1970, so every reader gets the same thing. */
export function toShopFileValue(v: unknown): ShopFileValue {
  if (v instanceof Date) return v.getTime();
  if (v === undefined) return null;
  if (Array.isArray(v)) return v.map(toShopFileValue);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toShopFileValue(x)]));
  return v as ShopFileValue;
}

/** A row as stored, minus secrets, with dates as milliseconds. */
export function toShopFileRow(row: Record<string, unknown>): ShopFileRow {
  const skip: readonly string[] = SHOP_FILE_EXCLUDED.columns;
  return Object.fromEntries(Object.entries(row).filter(([k]) => !skip.includes(k)).map(([k, v]) => [k, toShopFileValue(v)]));
}

export function makeShopFile(input: Omit<ShopFile, "format" | "version" | "tables"> & { tables: Record<string, Record<string, unknown>[]> }): ShopFile {
  const skip: readonly string[] = SHOP_FILE_EXCLUDED.tables;
  return {
    format: SHOP_FILE_FORMAT,
    version: SHOP_FILE_VERSION,
    exportedAt: input.exportedAt,
    exportedBy: input.exportedBy,
    shop: input.shop,
    tables: Object.fromEntries(
      Object.entries(input.tables)
        .filter(([name]) => !skip.includes(name))
        .map(([name, rows]) => [name, rows.map((r) => toShopFileRow(name === "app_settings" ? withoutSettingSecrets(r) : r))]),
    ),
    photos: input.photos,
  };
}

const shopFileSchema = z.object({
  format: z.literal(SHOP_FILE_FORMAT),
  version: z.number().int().min(1),
  exportedAt: z.string(),
  exportedBy: z.object({ edition: z.enum(["full", "offline"]), appVersion: z.string() }),
  shop: z.object({ name: z.string(), timezone: z.string(), currency: z.string() }),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  photos: z.array(z.string()).default([]),
});

/** Checks a parsed shop.json before anything reads it. */
export function readShopFile(raw: unknown): { ok: true; file: ShopFile } | { ok: false; error: string } {
  const head = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  if (head.format !== SHOP_FILE_FORMAT) return { ok: false, error: "That isn't a Shop OS shop file." };
  if (typeof head.version === "number" && head.version > SHOP_FILE_VERSION) {
    return { ok: false, error: "That shop file was made by a newer version of the app. Update the app, then try again." };
  }
  const parsed = shopFileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "That shop file is damaged or incomplete." };
  return { ok: true, file: parsed.data as ShopFile };
}
