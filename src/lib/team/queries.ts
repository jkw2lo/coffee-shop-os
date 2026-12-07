import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users, type Role } from "@/db/schema";

export type TeamMember = {
  id: string;
  name: string;
  role: Role;
  email: string | null;
  hasPin: boolean;
  hasPassword: boolean;
  active: boolean;
  lastSignInAt: number | null;
};

export async function getTeam(): Promise<TeamMember[]> {
  const rows = await db.select().from(users).orderBy(asc(users.name));
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role,
    email: u.email,
    hasPin: !!u.pinHash,
    hasPassword: !!u.passwordHash,
    active: u.active,
    lastSignInAt: u.lastSignInAt?.getTime() ?? null,
  }));
}
