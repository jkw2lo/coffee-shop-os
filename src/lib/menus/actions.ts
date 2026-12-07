"use server";

import { and, asc, eq, inArray, max } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { menuItems, menus, recipes, SEASONS } from "@/db/schema";
import { getT } from "@/i18n/server";
import { createStarterRecipes } from "@/lib/setup/starter-write";
import { getCurrentUser } from "@/lib/session";
import { ITEMS_TAG, RECIPES_TAG } from "@/lib/tags";

type Result = { ok: true } | { ok: false; error: string };
const NO: Result = { ok: false, error: "Only owners and managers can change menus." };
const DATE = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).transform((v) => v || null);

const menuSchema = z
  .object({
    name: z.string().trim().min(1, "Name the menu").max(80),
    season: z.enum(SEASONS),
    startsOn: DATE,
    endsOn: DATE,
    active: z.boolean(),
    notes: z.string().trim().max(500),
  })
  .refine((m) => !m.startsOn || !m.endsOn || m.startsOn <= m.endsOn, { message: "The menu must end after it starts" });

async function editor() {
  const u = await getCurrentUser();
  return u.can.editRecipes ? u : null;
}

export async function createMenu(raw: unknown): Promise<Result> {
  if (!(await editor())) return NO;
  const parsed = menuSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the menu." };
  const [row] = await db.insert(menus).values(parsed.data).returning({ id: menus.id });
  redirect(`/recipes/menus/${row.id}`);
}

export async function updateMenu(id: string, raw: unknown): Promise<Result> {
  if (!(await editor())) return NO;
  const parsed = menuSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the menu." };
  await db.update(menus).set({ ...parsed.data, updatedAt: new Date() }).where(eq(menus.id, id));
  refresh();
  return { ok: true };
}

export async function deleteMenu(id: string) {
  if (!(await editor())) redirect("/recipes/menus");
  await db.delete(menus).where(eq(menus.id, id));
  redirect("/recipes/menus");
}

async function nextOrder(menuId: string) {
  const [r] = await db.select({ m: max(menuItems.sortOrder) }).from(menuItems).where(eq(menuItems.menuId, menuId));
  return (r?.m ?? -1) + 1;
}

export async function addMenuItems(menuId: string, recipeIds: string[]): Promise<Result> {
  if (!(await editor())) return NO;
  const ids = [...new Set(recipeIds.map(String))];
  if (!ids.length) return { ok: false, error: "Pick at least one recipe." };
  const [existing, found] = await Promise.all([
    db.select({ recipeId: menuItems.recipeId }).from(menuItems).where(eq(menuItems.menuId, menuId)),
    db.select({ id: recipes.id }).from(recipes).where(inArray(recipes.id, ids)),
  ]);
  const have = new Set(existing.map((e) => e.recipeId));
  const add = found.map((f) => f.id).filter((id) => !have.has(id));
  let order = await nextOrder(menuId);
  if (add.length) await db.insert(menuItems).values(add.map((recipeId) => ({ menuId, recipeId, sortOrder: order++ })));
  refresh();
  return { ok: true };
}

const itemSchema = z.object({
  displayName: z.string().trim().max(80),
  description: z.string().trim().max(200),
  section: z.string().trim().max(60),
  featured: z.boolean(),
  available: z.boolean(),
});

export async function updateMenuItem(id: string, raw: unknown): Promise<Result> {
  if (!(await editor())) return NO;
  const parsed = itemSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the item." };
  await db.update(menuItems).set(parsed.data).where(eq(menuItems.id, id));
  refresh();
  return { ok: true };
}

/** Sold out / back on. Shift leads can do this too, mid-shift. */
export async function setItemAvailable(id: string, available: boolean): Promise<Result> {
  const u = await getCurrentUser();
  if (!u.can.editRecipes && !u.can.draftOrders) return { ok: false, error: "Ask a shift lead or manager to mark this." };
  await db.update(menuItems).set({ available }).where(eq(menuItems.id, id));
  refresh();
  return { ok: true };
}

export async function moveMenuItem(id: string, dir: -1 | 1): Promise<Result> {
  if (!(await editor())) return NO;
  const item = await db.query.menuItems.findFirst({ where: eq(menuItems.id, id) });
  if (!item) return { ok: false, error: "That item was removed." };
  const list = await db.select().from(menuItems).where(eq(menuItems.menuId, item.menuId)).orderBy(asc(menuItems.sortOrder));
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return { ok: true };
  [list[i], list[j]] = [list[j], list[i]];
  await db.transaction(async (tx) => {
    for (const [k, x] of list.entries()) await tx.update(menuItems).set({ sortOrder: k }).where(eq(menuItems.id, x.id));
  });
  refresh();
  return { ok: true };
}

export async function removeMenuItem(id: string): Promise<Result> {
  if (!(await editor())) return NO;
  await db.delete(menuItems).where(eq(menuItems.id, id));
  refresh();
  return { ok: true };
}

/** Adds a seasonal idea as a recipe (with any syrup it needs) and puts it on the menu. */
export async function addSeasonalIdea(menuId: string, templateName: string): Promise<Result> {
  const user = await editor();
  if (!user) return NO;
  const t = await getT();
  await createStarterRecipes(db, [String(templateName)], user.name, t);
  const name = t(String(templateName));
  const recipe =
    (await db.query.recipes.findFirst({ where: eq(recipes.name, name) })) ??
    (await db.query.recipes.findFirst({ where: eq(recipes.name, String(templateName)) }));
  if (!recipe) return { ok: false, error: "Couldn't add that recipe." };
  const already = await db.query.menuItems.findFirst({ where: and(eq(menuItems.menuId, menuId), eq(menuItems.recipeId, recipe.id)) });
  if (!already) await db.insert(menuItems).values({ menuId, recipeId: recipe.id, sortOrder: await nextOrder(menuId), featured: true });
  updateTag(RECIPES_TAG);
  updateTag(ITEMS_TAG);
  refresh();
  return { ok: true };
}
