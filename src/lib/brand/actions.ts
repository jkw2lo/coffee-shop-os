"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { appSettings, BRAND_FILE_KINDS, brandDesigns, brandFiles, DESIGN_KINDS, menus, type DesignKind } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { DESIGN_INFO, defaultDesign, designSchemas } from "@/core/brand/designs";
import { brandKitSchema } from "@/core/brand/kit";
import { designContext, getBrandKit, KIT_KEY } from "./queries";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };
const NO = { ok: false as const, error: "Only owners and managers can change the brand." };

async function canManage() {
  const u = await getCurrentUser();
  return u.can.manageBrand ? u : null;
}

export async function saveBrandKit(raw: unknown): Promise<Result> {
  if (!(await canManage())) return NO;
  const parsed = brandKitSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the kit." };
  await db
    .insert(appSettings)
    .values({ key: KIT_KEY, value: parsed.data })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: parsed.data } });
  refresh();
  return { ok: true, data: null };
}

export async function createDesign(kind: DesignKind) {
  const user = await canManage();
  if (!user || !DESIGN_KINDS.includes(kind)) redirect("/brand");
  const { kit } = await getBrandKit();
  const count = (await db.select({ id: brandDesigns.id }).from(brandDesigns).where(eq(brandDesigns.kind, kind))).length;
  const [row] = await db
    .insert(brandDesigns)
    .values({
      kind,
      name: count ? `${DESIGN_INFO[kind].label} ${count + 1}` : DESIGN_INFO[kind].label,
      data: defaultDesign(kind, designContext(kit, user.name)) as Record<string, unknown>,
    })
    .returning({ id: brandDesigns.id });
  redirect(`/brand/designs/${row.id}`);
}

/** A menu board design that shows one menu, made from the menu's page. */
export async function createMenuBoardFor(menuId: string) {
  const user = await canManage();
  if (!user) redirect("/recipes/menus");
  const { kit } = await getBrandKit();
  const menu = await db.query.menus.findFirst({ where: eq(menus.id, menuId) });
  if (!menu) redirect("/recipes/menus");
  const data = { ...(defaultDesign("menu", designContext(kit, user.name)) as Record<string, unknown>), title: menu.name, source: menuId };
  const [row] = await db.insert(brandDesigns).values({ kind: "menu", name: menu.name, data }).returning({ id: brandDesigns.id });
  redirect(`/brand/designs/${row.id}`);
}

export async function saveDesign(id: string, name: string, data: unknown): Promise<Result> {
  if (!(await canManage())) return NO;
  const existing = await db.query.brandDesigns.findFirst({ where: eq(brandDesigns.id, id) });
  if (!existing) return { ok: false, error: "This design was deleted." };
  const cleanName = z.string().trim().min(1, "Name the design").max(80).safeParse(name);
  if (!cleanName.success) return { ok: false, error: cleanName.error.issues[0]!.message };
  const parsed = designSchemas[existing.kind].safeParse(data);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the design." };
  await db
    .update(brandDesigns)
    .set({ name: cleanName.data, data: parsed.data as Record<string, unknown>, updatedAt: new Date() })
    .where(eq(brandDesigns.id, id));
  refresh();
  return { ok: true, data: null };
}

export async function duplicateDesign(id: string) {
  if (!(await canManage())) redirect("/brand");
  const existing = await db.query.brandDesigns.findFirst({ where: eq(brandDesigns.id, id) });
  if (!existing) redirect("/brand");
  const [row] = await db
    .insert(brandDesigns)
    .values({ kind: existing.kind, name: `${existing.name} (copy)`.slice(0, 80), data: existing.data })
    .returning({ id: brandDesigns.id });
  redirect(`/brand/designs/${row.id}`);
}

export async function deleteDesign(id: string) {
  if (!(await canManage())) redirect("/brand");
  await db.delete(brandDesigns).where(eq(brandDesigns.id, id));
  redirect("/brand");
}

const fileSchema = z.object({
  name: z.string().trim().min(1, "Name the file").max(120),
  file: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/, "Upload the file first"),
  kind: z.enum(BRAND_FILE_KINDS),
  notes: z.string().trim().max(500),
});

export async function addBrandFile(raw: unknown): Promise<Result> {
  if (!(await canManage())) return NO;
  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the file." };
  await db.insert(brandFiles).values(parsed.data);
  refresh();
  return { ok: true, data: null };
}

export async function updateBrandFile(id: string, raw: unknown): Promise<Result> {
  if (!(await canManage())) return NO;
  const parsed = fileSchema.omit({ file: true }).safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the file." };
  await db.update(brandFiles).set({ ...parsed.data, updatedAt: new Date() }).where(eq(brandFiles.id, id));
  refresh();
  return { ok: true, data: null };
}

export async function deleteBrandFile(id: string): Promise<Result> {
  if (!(await canManage())) return NO;
  await db.delete(brandFiles).where(eq(brandFiles.id, id));
  refresh();
  return { ok: true, data: null };
}

/** Makes an uploaded image the kit's logo. */
export async function setLogoFromFile(file: string): Promise<Result> {
  if (!(await canManage())) return NO;
  const { kit } = await getBrandKit();
  return saveBrandKit({ ...kit, logo: { source: "upload", file, made: kit.logo.made } });
}
