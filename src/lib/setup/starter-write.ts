import type { Db } from "@/db";
import { and, eq, isNull } from "drizzle-orm";
import { checklistItems, checklists, items, recipes, sopSteps, sopVersions, sops } from "@/db/schema";
import { loadEdges } from "@/lib/recipes/edges";
import { writeRecipe } from "@/lib/recipes/mutations";
import type { RecipeInput } from "@/core/recipes/validation";
import { parseRecipeCsv, planRecipeImport } from "@/core/setup/recipe-import";
import { planStarterRecipes, TEMPLATE_ITEMS } from "@/core/setup/recipe-templates";
import { STARTER_CHECKLISTS } from "@/core/setup/starter-checklists";
import { STARTER_ITEM_PROCEDURE, STARTER_PROCEDURES } from "@/core/setup/starter-procedures";
import type { T } from "@/i18n/translate";

const same: T = (s) => s;

const key = (s: string) => s.trim().toLowerCase();

/**
 * Adds the picked starter recipes, plus the sub-recipes and items they need.
 * Skips anything the shop already has by name. Framework-free for scripts and tests.
 */
/** `tr` translates names, steps and notes so the recipes are created in the shop's language. */
export async function createStarterRecipes(db: Db, picked: string[], changedBy: string, tr: T = same) {
  const [recipeRows, itemRows] = await Promise.all([
    db.select({ id: recipes.id, name: recipes.name, status: recipes.status }).from(recipes),
    db.select({ id: items.id, name: items.name }).from(items),
  ]);
  const live = recipeRows.filter((r) => r.status !== "archived");
  const plan = planStarterRecipes(
    picked,
    live.map((r) => r.name),
    itemRows.map((i) => i.name),
    (n) => tr(n),
  );
  if (plan.create.length === 0) return { recipes: 0, items: 0 };
  // Look things up by English or local name.
  const lookup = <V,>(map: Map<string, V>, english: string) => map.get(key(tr(english))) ?? map.get(key(english));

  const itemId = new Map(itemRows.map((i) => [key(i.name), i.id]));
  const recipeId = new Map(live.map((r) => [key(r.name), r.id]));
  if (plan.newItems.length) {
    const created = await db
      .insert(items)
      .values(
        plan.newItems.map((name) => {
          const t = TEMPLATE_ITEMS[name];
          return {
            name: tr(name),
            category: t.category,
            unit: t.unit,
            allergens: t.allergens ?? [],
            costExempt: t.costExempt ?? false,
          };
        }),
      )
      .returning({ id: items.id, name: items.name });
    for (const i of created) itemId.set(key(i.name), i.id);
  }

  for (const t of plan.create) {
    const sizes = t.sizes ?? ["Standard"];
    const variants = sizes.map((name, i) => ({
      id: crypto.randomUUID(),
      name: tr(name),
      price: t.prices?.[i] ?? null,
    }));
    const input: RecipeInput = {
      name: tr(t.name),
      type: t.type,
      category: tr(t.category),
      description: t.description ? tr(t.description) : "",
      yieldQty: t.yieldQty ?? null,
      yieldUnit: t.yieldUnit ?? null,
      prepMinutes: t.prepMinutes ?? null,
      notes: t.notes ? tr(t.notes) : "",
      status: "active",
      changeNote: "Added from the starter library",
      variants,
      components: t.lines.map((line) => {
        const qtys = Array.isArray(line.qty) ? line.qty : variants.map(() => line.qty as number);
        const amounts: Record<string, number> = {};
        variants.forEach((v, i) => {
          const q = qtys[i];
          if (q !== null && q !== undefined) amounts[v.id] = q;
        });
        return {
          id: crypto.randomUUID(),
          itemId: line.item ? (lookup(itemId, line.item) ?? null) : null,
          subRecipeId: line.recipe ? (lookup(recipeId, line.recipe) ?? null) : null,
          unit: line.unit,
          note: line.note ? tr(line.note) : "",
          amounts,
        };
      }),
      steps: t.steps.map((text) => ({ id: crypto.randomUUID(), text: tr(text) })),
    };
    const id = await writeRecipe(db, input, { changedBy, edges: await loadEdges() });
    recipeId.set(key(tr(t.name)), id);
  }

  return { recipes: plan.create.length, items: plan.newItems.length };
}

/** Adds the named starter checklists the shop doesn't already have. Returns how many. */
/**
 * Makes sure the given starter procedures exist, reusing any the shop already
 * has by title. Returns each procedure's id by starter key.
 */
async function ensureStarterProcedures(db: Db, keys: string[], changedBy: string, tr: T) {
  const rows = await db.select({ id: sops.id, title: sops.title, status: sops.status }).from(sops);
  const byTitle = new Map(rows.filter((r) => r.status !== "archived").map((r) => [key(r.title), r.id]));
  const ids = new Map<string, string>();
  let created = 0;
  for (const p of STARTER_PROCEDURES.filter((sp) => keys.includes(sp.key))) {
    const found = byTitle.get(key(tr(p.title))) ?? byTitle.get(key(p.title));
    if (found) {
      ids.set(p.key, found);
      continue;
    }
    const id = crypto.randomUUID();
    const steps = p.steps.map((st) => ({
      id: crypto.randomUUID(),
      text: tr(st.text),
      note: st.note ? tr(st.note) : "",
      photo: null,
      timerSeconds: st.timerSeconds ?? null,
    }));
    const fields = { title: tr(p.title), category: tr(p.category), summary: tr(p.summary), status: "active" as const };
    await db.insert(sops).values({ id, ...fields, version: 1 });
    await db.insert(sopSteps).values(steps.map((st, i) => ({ ...st, sopId: id, sortOrder: i })));
    await db.insert(sopVersions).values({
      sopId: id,
      version: 1,
      changeNote: tr("Starter procedure"),
      changedBy,
      notify: false,
      snapshot: { id, ...fields, changeNote: "", steps },
    });
    ids.set(p.key, id);
    created++;
  }
  return { ids, created };
}

/** The starter procedure keys used by the given starter checklists. */
const proceduresFor = (names: string[]) => [
  ...new Set(
    STARTER_CHECKLISTS.filter((c) => names.includes(c.name))
      .flatMap((c) => c.items.map((i) => STARTER_ITEM_PROCEDURE[i.label]))
      .filter(Boolean),
  ),
];

/**
 * Adds the picked starter procedures and links them to checklist items that
 * match a starter item and have no procedure yet. Returns how many of each.
 */
export async function createStarterProcedures(db: Db, keys: string[], changedBy: string, tr: T = same) {
  const { ids, created } = await ensureStarterProcedures(db, keys, changedBy, tr);
  const byLabel = new Map<string, string>();
  for (const [label, k] of Object.entries(STARTER_ITEM_PROCEDURE)) {
    const id = ids.get(k);
    if (!id) continue;
    byLabel.set(key(label), id);
    byLabel.set(key(tr(label)), id);
  }
  const open = await db.select({ id: checklistItems.id, label: checklistItems.label }).from(checklistItems).where(isNull(checklistItems.sopId));
  let linked = 0;
  for (const item of open) {
    const id = byLabel.get(key(item.label));
    if (!id) continue;
    await db.update(checklistItems).set({ sopId: id }).where(and(eq(checklistItems.id, item.id), isNull(checklistItems.sopId)));
    linked++;
  }
  return { created, linked };
}

export async function createStarterChecklists(db: Db, names: string[], tr: T = same, changedBy = "Setup") {
  const existing = new Set(
    (await db.select({ name: checklists.name }).from(checklists)).map((c) => key(c.name)),
  );
  const toAdd = STARTER_CHECKLISTS.filter(
    (c) => names.includes(c.name) && !existing.has(key(c.name)) && !existing.has(key(tr(c.name))),
  );
  if (toAdd.length === 0) return 0;
  // Each item that has a starter procedure gets linked to it, so staff can
  // tap How to or Step through from the checklist.
  const { ids } = await ensureStarterProcedures(db, proceduresFor(toAdd.map((c) => c.name)), changedBy, tr);
  await db.transaction(async (tx) => {
    let order = existing.size;
    for (const c of toAdd) {
      const id = crypto.randomUUID();
      await tx.insert(checklists).values({
        id,
        name: tr(c.name),
        description: tr(c.description),
        windowStart: c.windowStart,
        windowEnd: c.windowEnd,
        ...(c.days ? { days: c.days } : {}),
        sortOrder: order++,
      });
      await tx.insert(checklistItems).values(
        c.items.map((item, i) => ({
          checklistId: id,
          sortOrder: i,
          label: tr(item.label),
          kind: item.kind ?? "check",
          unit: item.unit ?? "",
          min: item.min ?? null,
          max: item.max ?? null,
          required: item.required ?? true,
          sopId: STARTER_ITEM_PROCEDURE[item.label] ? (ids.get(STARTER_ITEM_PROCEDURE[item.label]) ?? null) : null,
        })),
      );
    }
  });
  return toAdd.length;
}

/**
 * Imports recipes from spreadsheet text. Recipes the shop already has are
 * left alone; unknown ingredients become new items.
 */
export async function importRecipesFromCsv(db: Db, csv: string, changedBy: string) {
  const parsed = parseRecipeCsv(csv);
  const [recipeRows, itemRows] = await Promise.all([
    db.select({ id: recipes.id, name: recipes.name, status: recipes.status }).from(recipes),
    db.select({ id: items.id, name: items.name }).from(items),
  ]);
  const live = recipeRows.filter((r) => r.status !== "archived");
  const plan = planRecipeImport(
    parsed,
    live.map((r) => r.name),
    itemRows.map((i) => i.name),
  );
  if (plan.errors.length) return { ok: false as const, errors: plan.errors };

  const itemId = new Map(itemRows.map((i) => [key(i.name), i.id]));
  const recipeId = new Map(live.map((r) => [key(r.name), r.id]));

  if (plan.newItems.length) {
    const created = await db
      .insert(items)
      .values(plan.newItems.map((i) => ({ name: i.name, category: "ingredient" as const, unit: i.unit })))
      .returning({ id: items.id, name: items.name });
    for (const i of created) itemId.set(key(i.name), i.id);
  }

  for (const r of plan.create) {
    const variants = r.sizes.map((s) => ({ id: crypto.randomUUID(), name: s.name, price: s.price }));
    const variantId = new Map(variants.map((v) => [v.name, v.id]));
    const input: RecipeInput = {
      name: r.name,
      type: r.type,
      category: r.category,
      description: "",
      yieldQty: null,
      yieldUnit: null,
      prepMinutes: null,
      notes: "",
      status: "active",
      changeNote: "Imported from a spreadsheet",
      variants,
      components: r.lines.map((l) => {
        const k = key(l.ingredient);
        const sub = recipeId.get(k);
        const amounts: Record<string, number> = {};
        for (const [size, qty] of Object.entries(l.amounts)) amounts[variantId.get(size)!] = qty;
        return {
          id: crypto.randomUUID(),
          itemId: sub ? null : (itemId.get(k) ?? null),
          subRecipeId: sub ?? null,
          unit: l.unit,
          note: "",
          amounts,
        };
      }),
      steps: [],
    };
    const id = await writeRecipe(db, input, { changedBy, edges: await loadEdges() });
    recipeId.set(key(r.name), id);
  }
  return {
    ok: true as const,
    recipes: plan.create.length,
    items: plan.newItems.length,
    skipped: plan.skipped,
  };
}
