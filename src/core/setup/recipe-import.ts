import { RECIPE_TYPES, type RecipeType } from "@/db/schema";
import { parseCsv, parseNumber } from "@/core/sales/csv";
import { dimensionOf, normalizeUnit } from "@/core/units";

/**
 * Reads recipes from a spreadsheet saved as CSV. One row per ingredient per
 * size, the way most people already keep recipes:
 *
 *   Recipe, Type, Category, Size, Price, Ingredient, Amount, Unit
 *   Latte,  drink, Espresso, 12 oz, 4.75, Whole milk, 270, ml
 *   ,       ,      ,         12 oz, ,     Espresso beans, 18, g
 *
 * A blank Recipe cell continues the recipe above. A blank Size means one size.
 * Ingredients can name another recipe in the file, e.g. a syrup.
 * Framework-free and pure, so the browser can preview what the server imports.
 */

export const IMPORT_COLUMNS = ["Recipe", "Type", "Category", "Size", "Price", "Ingredient", "Amount", "Unit"] as const;
type Column = (typeof IMPORT_COLUMNS)[number];

const ALIASES: Record<Column, string[]> = {
  Recipe: ["recipe", "recipe name", "drink", "product", "menu item", "name", "item name", "配方", "配方名称", "饮品", "品名"],
  Type: ["type", "kind", "类型"],
  Category: ["category", "group", "menu category", "section", "分类", "类别"],
  Size: ["size", "variant", "variation", "规格", "杯型"],
  Price: ["price", "menu price", "sell price", "retail price", "价格", "售价"],
  Ingredient: ["ingredient", "ingredients", "component", "item", "原料", "物料", "配料"],
  Amount: ["amount", "qty", "quantity", "measure", "用量", "数量"],
  Unit: ["unit", "units", "uom", "measure unit", "单位"],
};

export const TEMPLATE_CSV = [
  IMPORT_COLUMNS.join(","),
  "Latte,drink,Espresso,12 oz,4.75,Espresso beans,18,g",
  ",,,12 oz,,Whole milk,270,ml",
  ",,,16 oz,5.25,Espresso beans,18,g",
  ",,,16 oz,,Whole milk,360,ml",
  "Vanilla syrup,batch,Syrups,,,Sugar,1000,g",
  ",,,,,Water,1000,ml",
  ",,,,,Vanilla extract,30,ml",
  "Vanilla latte,drink,Espresso,12 oz,5.25,Vanilla syrup,15,ml",
  ",,,12 oz,,Espresso beans,18,g",
  ",,,12 oz,,Whole milk,255,ml",
].join("\n");

export type ImportedLine = {
  /** As written in the file. */
  ingredient: string;
  unit: string;
  /** Size name → amount. */
  amounts: Record<string, number>;
};

export type ImportedRecipe = {
  name: string;
  type: RecipeType;
  category: string;
  sizes: { name: string; price: number | null }[];
  lines: ImportedLine[];
  /** First spreadsheet row of the recipe, for messages. */
  row: number;
};

export type ImportIssue = { row: number; message: string };

export type ParsedImport = {
  recipes: ImportedRecipe[];
  errors: ImportIssue[];
  warnings: ImportIssue[];
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

function findColumns(header: string[]): Partial<Record<Column, number>> {
  const cells = header.map(norm);
  const map: Partial<Record<Column, number>> = {};
  for (const col of IMPORT_COLUMNS) {
    const i = cells.findIndex((c) => ALIASES[col].includes(c));
    if (i >= 0 && !Object.values(map).includes(i)) map[col] = i;
  }
  return map;
}

function typeFrom(raw: string, category: string): RecipeType {
  const t = norm(raw);
  if ((RECIPE_TYPES as readonly string[]).includes(t)) return t as RecipeType;
  if (["饮品", "饮料"].includes(t)) return "drink";
  if (["餐食", "食品", "烘焙"].includes(t)) return "food";
  if (["批量", "备料", "糖浆", "酱汁"].includes(t)) return "batch";
  if (["prep", "batch / prep", "sub-recipe", "syrup", "sauce"].includes(t)) return "batch";
  if (["bakery", "pastry", "kitchen", "snack"].includes(t)) return "food";
  if (!t && /syrup|sauce|batch|prep|concentrate/i.test(category)) return "batch";
  return "drink";
}

export function parseRecipeCsv(text: string): ParsedImport {
  const rows = parseCsv(text);
  const errors: ImportIssue[] = [];
  const warnings: ImportIssue[] = [];
  if (rows.length < 2) {
    return { recipes: [], errors: [{ row: 1, message: "The file needs a header row and at least one recipe row." }], warnings };
  }
  const cols = findColumns(rows[0]);
  for (const need of ["Recipe", "Ingredient", "Amount"] as const) {
    if (cols[need] === undefined) {
      errors.push({ row: 1, message: `Couldn't find a "${need}" column. Use the template's headings.` });
    }
  }
  if (errors.length) return { recipes: [], errors, warnings };

  const cell = (r: string[], c: Column) => {
    const i = cols[c];
    return i === undefined ? "" : (r[i] ?? "").trim();
  };

  const byName = new Map<string, ImportedRecipe>();
  let current: ImportedRecipe | null = null;

  rows.slice(1).forEach((r, idx) => {
    const rowNo = idx + 2;
    const name = cell(r, "Recipe");
    if (name) {
      const existing = byName.get(norm(name));
      if (existing) current = existing;
      else {
        const category = cell(r, "Category");
        current = {
          name,
          type: typeFrom(cell(r, "Type"), category),
          category,
          sizes: [],
          lines: [],
          row: rowNo,
        };
        byName.set(norm(name), current);
      }
    }
    if (!current) {
      errors.push({ row: rowNo, message: "This row has no recipe name above it." });
      return;
    }
    const recipe: ImportedRecipe = current;
    if (!recipe.category && cell(r, "Category")) recipe.category = cell(r, "Category");

    const sizeName = cell(r, "Size") || "Standard";
    let size = recipe.sizes.find((s) => norm(s.name) === norm(sizeName));
    if (!size) {
      size = { name: sizeName, price: null };
      recipe.sizes.push(size);
    }
    const priceRaw = cell(r, "Price");
    if (priceRaw) {
      const price = parseNumber(priceRaw);
      if (price === null || price < 0) warnings.push({ row: rowNo, message: `Couldn't read the price "${priceRaw}", so it was left blank.` });
      else if (size.price === null) size.price = price;
    }

    const ingredient = cell(r, "Ingredient");
    const amountRaw = cell(r, "Amount");
    if (!ingredient && !amountRaw) return; // a price-only or size-only row
    if (!ingredient) {
      errors.push({ row: rowNo, message: "Amount with no ingredient." });
      return;
    }
    const amount = parseNumber(amountRaw);
    if (amount === null || amount < 0) {
      errors.push({ row: rowNo, message: `"${ingredient}" needs an amount (got "${amountRaw || "blank"}").` });
      return;
    }
    const unit = normalizeUnit(cell(r, "Unit") || "each");
    let line = recipe.lines.find((l) => norm(l.ingredient) === norm(ingredient) && l.unit === unit);
    if (!line) {
      line = { ingredient, unit, amounts: {} };
      recipe.lines.push(line);
    }
    if (line.amounts[size.name] !== undefined) {
      warnings.push({ row: rowNo, message: `"${ingredient}" appears twice in ${recipe.name} (${size.name}); the amounts were added together.` });
      line.amounts[size.name] += amount;
    } else line.amounts[size.name] = amount;
  });

  const recipes = [...byName.values()];
  for (const r of recipes) {
    if (r.lines.length === 0) warnings.push({ row: r.row, message: `${r.name} has no ingredients yet.` });
    if (r.sizes.length > 12) errors.push({ row: r.row, message: `${r.name} has more than 12 sizes.` });
    if (r.lines.length > 60) errors.push({ row: r.row, message: `${r.name} has more than 60 ingredients.` });
    if (r.name.length > 120) errors.push({ row: r.row, message: `The name "${r.name.slice(0, 30)}…" is too long.` });
    if (r.category.length > 60) errors.push({ row: r.row, message: `${r.name}'s category is too long.` });
    for (const s of r.sizes) {
      if (s.name.length > 60) errors.push({ row: r.row, message: `A size of ${r.name} has a very long name.` });
    }
    for (const l of r.lines) {
      if (l.ingredient.length > 120) errors.push({ row: r.row, message: `An ingredient of ${r.name} has a very long name.` });
      if (l.unit.length > 30) errors.push({ row: r.row, message: `The unit "${l.unit.slice(0, 20)}…" in ${r.name} is too long.` });
    }
    if (r.lines.some((l) => norm(l.ingredient) === norm(r.name))) {
      errors.push({ row: r.row, message: `${r.name} lists itself as an ingredient.` });
    }
  }
  return { recipes, errors, warnings };
}

/** The unit to create a new item in, from how a recipe measures it. */
export function baseUnitFor(unit: string): string {
  const dim = dimensionOf(unit);
  if (dim === "mass") return "g";
  if (dim === "volume") return "ml";
  if (dim === "count") return "each";
  return unit;
}

export type ImportPlan = {
  /** Recipes to create, sub-recipes first. */
  create: ImportedRecipe[];
  /** Recipes in the file the shop already has by name; left alone. */
  skipped: string[];
  /** Ingredients that match nothing, so become new items: name → unit. */
  newItems: { name: string; unit: string }[];
  /** Ingredients that are recipes (in the file or already in the app). */
  subRecipes: string[];
  errors: ImportIssue[];
};

/**
 * Matches each ingredient to a recipe in the file, an existing recipe or an
 * existing item (by name, ignoring case), and orders recipes so the ones used
 * as ingredients are created first.
 */
export function planRecipeImport(
  parsed: ParsedImport,
  existingRecipeNames: string[],
  existingItemNames: string[],
): ImportPlan {
  const haveRecipe = new Set(existingRecipeNames.map(norm));
  const haveItem = new Set(existingItemNames.map(norm));
  const inFile = new Map(parsed.recipes.map((r) => [norm(r.name), r]));
  const errors = [...parsed.errors];
  const skipped = parsed.recipes.filter((r) => haveRecipe.has(norm(r.name))).map((r) => r.name);

  const newItems = new Map<string, { name: string; unit: string }>();
  const subRecipes = new Set<string>();
  for (const r of parsed.recipes) {
    if (haveRecipe.has(norm(r.name))) continue;
    for (const l of r.lines) {
      const k = norm(l.ingredient);
      if (inFile.has(k) || haveRecipe.has(k)) subRecipes.add(inFile.get(k)?.name ?? l.ingredient);
      else if (!haveItem.has(k) && !newItems.has(k)) newItems.set(k, { name: l.ingredient, unit: baseUnitFor(l.unit) });
    }
  }

  const create: ImportedRecipe[] = [];
  const state = new Map<string, "visiting" | "done">();
  const visit = (r: ImportedRecipe, chain: string[]) => {
    const k = norm(r.name);
    if (state.get(k) === "done" || haveRecipe.has(k)) return;
    if (state.get(k) === "visiting") {
      errors.push({ row: r.row, message: `These recipes use each other in a loop: ${[...chain, r.name].join(" → ")}.` });
      return;
    }
    state.set(k, "visiting");
    for (const l of r.lines) {
      const sub = inFile.get(norm(l.ingredient));
      if (sub) visit(sub, [...chain, r.name]);
    }
    state.set(k, "done");
    create.push(r);
  };
  for (const r of parsed.recipes) visit(r, []);

  return { create, skipped, newItems: [...newItems.values()], subRecipes: [...subRecipes], errors };
}
