import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { menuItems, menus, recipes, recipeVariants } from "@/db/schema";
import type { MenuRecipe } from "@/core/brand/designs";
import { menuStatus, type MenuStatus } from "@/core/menus/seasons";

export type MenuSummary = typeof menus.$inferSelect & { status: MenuStatus; itemCount: number };

export type MenuItemRow = {
  id: string;
  recipeId: string;
  recipeName: string;
  recipeCategory: string;
  displayName: string;
  description: string;
  section: string;
  featured: boolean;
  available: boolean;
  prices: { name: string; price: number | null }[];
};

export async function getMenus(today: string): Promise<MenuSummary[]> {
  const [list, items] = await Promise.all([
    db.select().from(menus).orderBy(asc(menus.sortOrder), asc(menus.createdAt)),
    db.select({ menuId: menuItems.menuId }).from(menuItems),
  ]);
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.menuId, (counts.get(i.menuId) ?? 0) + 1);
  return list.map((m) => ({ ...m, status: menuStatus(m, today), itemCount: counts.get(m.id) ?? 0 }));
}

async function variantsByRecipe(ids: string[]) {
  if (!ids.length) return new Map<string, { name: string; price: number | null }[]>();
  const rows = await db.select().from(recipeVariants).where(inArray(recipeVariants.recipeId, ids)).orderBy(asc(recipeVariants.sortOrder));
  const out = new Map<string, { name: string; price: number | null }[]>();
  for (const v of rows) out.set(v.recipeId, [...(out.get(v.recipeId) ?? []), { name: v.name, price: v.price }]);
  return out;
}

export async function getMenuItems(menuIds: string[]): Promise<(MenuItemRow & { menuId: string })[]> {
  if (!menuIds.length) return [];
  const rows = await db
    .select({ i: menuItems, name: recipes.name, category: recipes.category, status: recipes.status })
    .from(menuItems)
    .innerJoin(recipes, eq(recipes.id, menuItems.recipeId))
    .where(inArray(menuItems.menuId, menuIds))
    .orderBy(asc(menuItems.sortOrder));
  const variants = await variantsByRecipe([...new Set(rows.map((r) => r.i.recipeId))]);
  return rows
    .filter((r) => r.status !== "archived")
    .map(({ i, name, category }) => ({
      id: i.id,
      menuId: i.menuId,
      recipeId: i.recipeId,
      recipeName: name,
      recipeCategory: category,
      displayName: i.displayName,
      description: i.description,
      section: i.section,
      featured: i.featured,
      available: i.available,
      prices: variants.get(i.recipeId) ?? [],
    }));
}

export async function getMenu(id: string, today: string) {
  const m = await db.query.menus.findFirst({ where: eq(menus.id, id) });
  if (!m) return null;
  return { ...m, status: menuStatus(m, today), items: await getMenuItems([id]) };
}

/** Recipes on menus that are on today, keyed by recipe id. */
export async function getLiveMenuRecipes(today: string) {
  const live = (await getMenus(today)).filter((m) => m.status === "live");
  const items = await getMenuItems(live.map((m) => m.id));
  const byRecipe = new Map<string, { menus: string[]; available: boolean; displayName: string }>();
  for (const i of items) {
    const name = live.find((m) => m.id === i.menuId)!.name;
    const prev = byRecipe.get(i.recipeId);
    byRecipe.set(i.recipeId, {
      menus: [...(prev?.menus ?? []), name],
      available: (prev?.available ?? true) && i.available,
      displayName: prev?.displayName || i.displayName,
    });
  }
  return byRecipe;
}

/**
 * Menu items as board rows: the customer-facing name, the section heading,
 * and sold-out items left out. `source` is "live" or a menu id.
 */
export async function getBoardItems(source: string, today: string): Promise<MenuRecipe[]> {
  const ids = source === "live" ? (await getMenus(today)).filter((m) => m.status === "live").map((m) => m.id) : [source];
  const items = await getMenuItems(ids);
  const seen = new Set<string>();
  return items
    .filter((i) => i.available && !seen.has(i.recipeId) && seen.add(i.recipeId))
    .map((i) => ({
      id: i.recipeId,
      name: (i.featured ? "★ " : "") + (i.displayName || i.recipeName),
      category: i.section || i.recipeCategory,
      description: i.description,
      sizes: i.prices,
    }));
}

/** Board rows for every source a menu board can show: menus on today, and each menu. */
export async function getBoardSources(today: string) {
  const list = await getMenus(today);
  const sources: Record<string, MenuRecipe[]> = { live: await getBoardItems("live", today) };
  for (const m of list) sources[m.id] = await getBoardItems(m.id, today);
  return { sources, menus: list.map((m) => ({ id: m.id, name: m.name })) };
}
