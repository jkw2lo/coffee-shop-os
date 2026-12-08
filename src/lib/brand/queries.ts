import { getRecipeList } from "@/lib/recipes/queries";
import { asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { appSettings, brandDesigns, brandFiles, recipes, recipeVariants, type DesignKind } from "@/db/schema";
import { getMainLocation } from "@/lib/shop";
import { defaultDesign, parseDesign, type AnyDesignData, type MenuRecipe } from "@/core/brand/designs";
import { brandKitSchema, defaultKit, type BrandKit } from "@/core/brand/kit";

export const KIT_KEY = "brand.kit";

/** The saved brand kit, or a starting kit built from the shop's name. */
export async function getBrandKit(): Promise<{ kit: BrandKit; saved: boolean }> {
  const [row, shop] = await Promise.all([
    db.query.appSettings.findFirst({ where: eq(appSettings.key, KIT_KEY) }),
    getMainLocation(),
  ]);
  const parsed = row ? brandKitSchema.safeParse(row.value) : null;
  if (parsed?.success) return { kit: parsed.data, saved: true };
  return { kit: defaultKit(shop.name), saved: false };
}

export function designContext(kit: BrandKit, owner: string) {
  return { tagline: kit.tagline, owner, ...kit.contact };
}

export type DesignRow = {
  id: string;
  kind: DesignKind;
  name: string;
  data: AnyDesignData;
  updatedAt: number;
};

function toRow(r: typeof brandDesigns.$inferSelect, kit: BrandKit): DesignRow {
  const fallback = defaultDesign(r.kind, designContext(kit, ""));
  const parsed = parseDesign(r.kind, r.data, fallback);
  return {
    id: r.id,
    kind: r.kind,
    name: r.name,
    data: (parsed.success ? parsed.data : fallback) as AnyDesignData,
    updatedAt: r.updatedAt.getTime(),
  };
}

export async function getDesigns(kit: BrandKit): Promise<DesignRow[]> {
  const rows = await db.select().from(brandDesigns).orderBy(desc(brandDesigns.updatedAt));
  return rows.map((r) => toRow(r, kit));
}

export async function getDesign(id: string, kit: BrandKit): Promise<DesignRow | null> {
  const r = await db.query.brandDesigns.findFirst({ where: eq(brandDesigns.id, id) });
  return r ? toRow(r, kit) : null;
}

export async function getBrandFiles() {
  const rows = await db.select().from(brandFiles).orderBy(desc(brandFiles.createdAt));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.getTime(), updatedAt: r.updatedAt.getTime() }));
}
export type BrandFileRow = Awaited<ReturnType<typeof getBrandFiles>>[number];

/** Active drinks and food with their sizes and menu prices, for menu boards. */
export async function getMenuSource(): Promise<MenuRecipe[]> {
  const rows = await db
    .select({ id: recipes.id, name: recipes.name, category: recipes.category, description: recipes.description })
    .from(recipes)
    .where(inArray(recipes.type, ["drink", "food"]))
    .orderBy(asc(recipes.name));
  const notActive = await db.select({ id: recipes.id }).from(recipes).where(ne(recipes.status, "active"));
  const inactive = new Set(notActive.map((r) => r.id));
  const variants = await db.select().from(recipeVariants).orderBy(asc(recipeVariants.sortOrder));
  const sizes = new Map<string, { name: string; price: number | null }[]>();
  for (const v of variants) {
    sizes.set(v.recipeId, [...(sizes.get(v.recipeId) ?? []), { name: v.name, price: v.price }]);
  }
  const allergens = new Map((await getRecipeList()).map((r) => [r.id, r.allergens]));
  return rows
    .filter((r) => !inactive.has(r.id))
    .map((r) => ({ ...r, sizes: sizes.get(r.id) ?? [], allergens: allergens.get(r.id) ?? [] }));
}
