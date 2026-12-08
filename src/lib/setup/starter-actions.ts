"use server";

import { updateTag } from "next/cache";
import { db } from "@/db";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";
import { ITEMS_TAG, PLAYBOOK_TAG, RECIPES_TAG } from "@/lib/tags";
import { RecipeSaveError } from "@/lib/recipes/mutations";
import type { ImportIssue } from "@/core/setup/recipe-import";
import { createStarterChecklists,
  createStarterProcedures, createStarterRecipes, importRecipesFromCsv } from "./starter-write";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function addStarterRecipes(
  picked: string[],
): Promise<Result<{ recipes: number; items: number }>> {
  const user = await getCurrentUser();
  if (!user.can.editRecipes) return { ok: false, error: "Only owners and managers can add recipes." };
  if (!Array.isArray(picked) || picked.length === 0) return { ok: false, error: "Pick at least one recipe." };
  try {
    const res = await createStarterRecipes(db, picked.map(String), user.name, await getT());
    if (res.recipes === 0) return { ok: false, error: "You already have all of those." };
    updateTag(RECIPES_TAG);
    if (res.items) updateTag(ITEMS_TAG);
    return { ok: true, data: res };
  } catch (e) {
    if (e instanceof RecipeSaveError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function addStarterChecklists(names: string[]): Promise<Result<{ added: number }>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return { ok: false, error: "Only owners and managers can add checklists." };
  const added = await createStarterChecklists(db, Array.isArray(names) ? names.map(String) : [], await getT(), user.name);
  if (added === 0) return { ok: false, error: "You already have those checklists." };
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: { added } };
}

export async function importRecipeSpreadsheet(
  csv: string,
): Promise<
  | { ok: true; data: { recipes: number; items: number; skipped: string[] } }
  | { ok: false; error: string; issues?: ImportIssue[] }
> {
  const user = await getCurrentUser();
  if (!user.can.editRecipes) return { ok: false, error: "Only owners and managers can add recipes." };
  if (typeof csv !== "string" || !csv.trim()) return { ok: false, error: "The file is empty." };
  if (csv.length > 2_000_000) return { ok: false, error: "That file is too big. Split it into smaller files." };
  try {
    const res = await importRecipesFromCsv(db, csv, user.name);
    if (!res.ok) return { ok: false, error: "Fix these rows and try again.", issues: res.errors };
    if (res.recipes === 0) return { ok: false, error: "You already have every recipe in that file." };
    updateTag(RECIPES_TAG);
    if (res.items) updateTag(ITEMS_TAG);
    return { ok: true, data: { recipes: res.recipes, items: res.items, skipped: res.skipped } };
  } catch (e) {
    if (e instanceof RecipeSaveError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function addStarterProcedures(keys: string[]): Promise<Result<{ created: number; linked: number }>> {
  const user = await getCurrentUser();
  if (!user.can.editPlaybook) return { ok: false, error: "Only owners and managers can add procedures." };
  const res = await createStarterProcedures(db, Array.isArray(keys) ? keys.map(String) : [], user.name, await getT());
  if (res.created === 0 && res.linked === 0) return { ok: false, error: "You already have those procedures, and they're linked." };
  updateTag(PLAYBOOK_TAG);
  return { ok: true, data: res };
}
