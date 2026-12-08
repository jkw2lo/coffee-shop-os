import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { users, type Role } from "@/db/schema";

export async function hasAnyUsers(): Promise<boolean> {
  return (await db.select({ id: users.id }).from(users).limit(1)).length > 0;
}

const ROLE_ORDER: Record<Role, number> = { owner: 0, manager: 1, lead: 2, staff: 3, bookkeeper: 4 };

/** People who can sign in with a PIN, for the sign-in screen. */
export async function getPinPeople(): Promise<{ id: string; name: string; role: Role; pinLength: number | null }[]> {
  const rows = await db
    .select({ id: users.id, name: users.name, role: users.role, pinLength: users.pinLength })
    .from(users)
    .where(and(eq(users.active, true), isNotNull(users.pinHash)))
    .orderBy(asc(users.name));
  return rows.sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name));
}
