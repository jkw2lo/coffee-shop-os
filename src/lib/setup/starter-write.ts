import type { Db } from "@/db";
import { checklistItems, checklists, items, recipes } from "@/db/schema";
import { loadEdges } from "@/lib/recipes/edges";
import { writeRecipe } from "@/lib/recipes/mutations";
import type { RecipeInput } from "@/lib/recipes/validation";
import { parseRecipeCsv, planRecipeImport } from "./recipe-import";
import { planStarterRecipes, TEMPLATE_ITEMS } from "./recipe-templates";
import { STARTER_CHECKLISTS } from "./starter-checklists";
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
export async function createStarterChecklists(db: Db, names: string[], tr: T = same) {
  const existing = new Set(
    (await db.select({ name: checklists.name }).from(checklists)).map((c) => key(c.name)),
  );
  const toAdd = STARTER_CHECKLISTS.filter(
    (c) => names.includes(c.name) && !existing.has(key(c.name)) && !existing.has(key(tr(c.name))),
  );
  if (toAdd.length === 0) return 0;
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
