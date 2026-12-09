import { eq, getTableColumns, getTableName, is, sql } from "drizzle-orm";
import { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import * as schema from "@/db/schema";
import type { ShopFile, ShopFileRow } from "@/core/shop-file";

const tables = (Object.values(schema) as unknown[]).filter((v): v is SQLiteTable => is(v, SQLiteTable));

/** A shop file row as the table's insert values: dates back to Date, unknown columns dropped. */
function toInsert(table: SQLiteTable, row: ShopFileRow): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    if (!(key in row)) continue;
    const value = row[key];
    out[key] = column.columnType === "SQLiteTimestamp" && typeof value === "number" ? new Date(value) : value;
  }
  return out;
}

export type Login = { userId: string; passwordHash?: string; pinHash: string; pinLength: number };

/**
 * Replaces everything in this shop with a shop file's tables, in one
 * transaction, and gives the listed people sign-in details (shop files carry
 * none). Rows go in whatever order the file lists them, so links between
 * tables are checked once, at commit; it all rolls back if any are broken.
 * Not a server action: callers check who may do this.
 */
export async function replaceShop(shop: ShopFile, logins: Login[]) {
  await db.transaction(async (tx) => {
    await tx.run(sql`PRAGMA defer_foreign_keys = ON`);
    for (const table of tables) await tx.delete(table);
    for (const table of tables) {
      const rows = shop.tables[getTableName(table)] ?? [];
      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100).map((r) => toInsert(table, r));
        if (chunk.length) await tx.insert(table).values(chunk as never);
      }
    }
    for (const { userId, ...hashes } of logins) {
      await tx.update(schema.users).set(hashes).where(eq(schema.users.id, userId));
    }
  });
}

/** Empties the shop entirely (every table), e.g. to start over after trying sample data. */
export async function emptyShop() {
  await db.transaction(async (tx) => {
    await tx.run(sql`PRAGMA defer_foreign_keys = ON`);
    for (const table of tables) await tx.delete(table);
  });
}
