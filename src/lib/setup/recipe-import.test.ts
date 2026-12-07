import { describe, expect, it } from "vitest";
import { baseUnitFor, parseRecipeCsv, planRecipeImport, TEMPLATE_CSV } from "./recipe-import";

describe("parseRecipeCsv", () => {
  it("reads the template: recipes, sizes, prices and per-size amounts", () => {
    const { recipes, errors, warnings } = parseRecipeCsv(TEMPLATE_CSV);
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(recipes.map((r) => r.name)).toEqual(["Latte", "Vanilla syrup", "Vanilla latte"]);
    const latte = recipes[0];
    expect(latte.type).toBe("drink");
    expect(latte.sizes).toEqual([
      { name: "12 oz", price: 4.75 },
      { name: "16 oz", price: 5.25 },
    ]);
    expect(latte.lines).toEqual([
      { ingredient: "Espresso beans", unit: "g", amounts: { "12 oz": 18, "16 oz": 18 } },
      { ingredient: "Whole milk", unit: "ml", amounts: { "12 oz": 270, "16 oz": 360 } },
    ]);
    expect(recipes[1].type).toBe("batch");
    expect(recipes[1].sizes).toEqual([{ name: "Standard", price: null }]);
  });

  it("accepts other common headings and a recipe split across the file", () => {
    const csv = [
      "Drink,Qty,UOM,Item,Sell price",
      "Mocha,30,ml,Chocolate sauce,$5.50",
      "Tea,1,each,Tea bag,",
      "mocha,240,ml,Milk,",
    ].join("\n");
    const { recipes, errors } = parseRecipeCsv(csv);
    expect(errors).toEqual([]);
    expect(recipes).toHaveLength(2);
    expect(recipes[0].lines.map((l) => l.ingredient)).toEqual(["Chocolate sauce", "Milk"]);
    expect(recipes[0].sizes[0].price).toBe(5.5);
  });

  it("reports missing columns and unreadable amounts with row numbers", () => {
    expect(parseRecipeCsv("Name,Thing\nA,B").errors[0].message).toMatch(/Ingredient/);
    const { errors } = parseRecipeCsv("Recipe,Ingredient,Amount,Unit\nLatte,Milk,lots,ml\n,Beans,18,g");
    expect(errors).toEqual([{ row: 2, message: '"Milk" needs an amount (got "lots").' }]);
  });

  it("flags a row with no recipe above it", () => {
    const { errors } = parseRecipeCsv("Recipe,Ingredient,Amount\n,Milk,10");
    expect(errors[0]).toEqual({ row: 2, message: "This row has no recipe name above it." });
  });
});

describe("Chinese headings", () => {
  it("reads a sheet with Chinese column names", () => {
    const { recipes, errors } = parseRecipeCsv("配方,类型,规格,价格,原料,用量,单位\n拿铁,饮品,中杯,28,牛奶,270,ml");
    expect(errors).toEqual([]);
    expect(recipes[0]).toMatchObject({ name: "拿铁", type: "drink", sizes: [{ name: "中杯", price: 28 }] });
  });
});

describe("planRecipeImport", () => {
  it("orders sub-recipes first and finds new ingredients", () => {
    const plan = planRecipeImport(parseRecipeCsv(TEMPLATE_CSV), [], ["whole milk"]);
    expect(plan.errors).toEqual([]);
    expect(plan.create.map((r) => r.name)).toEqual(["Latte", "Vanilla syrup", "Vanilla latte"]);
    expect(plan.subRecipes).toEqual(["Vanilla syrup"]);
    expect(plan.newItems).toEqual([
      { name: "Espresso beans", unit: "g" },
      { name: "Sugar", unit: "g" },
      { name: "Water", unit: "ml" },
      { name: "Vanilla extract", unit: "ml" },
    ]);
  });

  it("puts a sub-recipe defined later in the file before the recipe that uses it", () => {
    const csv = "Recipe,Ingredient,Amount,Unit\nVanilla latte,Vanilla syrup,15,ml\nVanilla syrup,Sugar,100,g";
    const plan = planRecipeImport(parseRecipeCsv(csv), [], []);
    expect(plan.create.map((r) => r.name)).toEqual(["Vanilla syrup", "Vanilla latte"]);
  });

  it("leaves existing recipes alone but still uses them as ingredients", () => {
    const plan = planRecipeImport(parseRecipeCsv(TEMPLATE_CSV), ["LATTE", "Vanilla Syrup"], []);
    expect(plan.skipped).toEqual(["Latte", "Vanilla syrup"]);
    expect(plan.create.map((r) => r.name)).toEqual(["Vanilla latte"]);
    expect(plan.newItems.map((i) => i.name)).toEqual(["Espresso beans", "Whole milk"]);
  });

  it("catches recipes that use each other", () => {
    const csv = "Recipe,Ingredient,Amount\nA,B,1\nB,A,1";
    expect(planRecipeImport(parseRecipeCsv(csv), [], []).errors[0].message).toMatch(/loop/);
  });
});

describe("baseUnitFor", () => {
  it("picks g, ml or each, and keeps units it doesn't know", () => {
    expect(baseUnitFor("kg")).toBe("g");
    expect(baseUnitFor("fl oz")).toBe("ml");
    expect(baseUnitFor("each")).toBe("each");
    expect(baseUnitFor("slice")).toBe("slice");
  });
});
