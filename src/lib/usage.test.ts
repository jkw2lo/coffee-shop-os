import { describe, expect, it } from "vitest";
import type { CostContext, CostItem, CostRecipe } from "./costing";
import { customUnitMap } from "./units";
import { addSaleUsage, computeVariance, type Usage } from "./usage";

const items: CostItem[] = [
  { id: "beans", name: "Beans", unit: "g", unitCost: 0.02 },
  { id: "milk", name: "Milk", unit: "ml", unitCost: 0.001 },
  { id: "sugar", name: "Sugar", unit: "g", unitCost: 0.002 },
  { id: "dough", name: "Dough", unit: "each", unitCost: 1 },
];

const espresso: CostRecipe = {
  id: "espresso",
  name: "Espresso",
  yieldQty: 1,
  yieldUnit: "shot",
  variants: [{ id: "e", name: "Standard", price: 3 }],
  components: [{ id: "c1", itemId: "beans", subRecipeId: null, unit: "g", amounts: { e: 18 } }],
};
const syrup: CostRecipe = {
  id: "syrup",
  name: "Syrup",
  yieldQty: 1,
  yieldUnit: "L",
  variants: [{ id: "s", name: "Standard", price: null }],
  components: [{ id: "c2", itemId: "sugar", subRecipeId: null, unit: "g", amounts: { s: 1000 } }],
};
const latte: CostRecipe = {
  id: "latte",
  name: "Latte",
  yieldQty: null,
  yieldUnit: null,
  variants: [
    { id: "small", name: "12 oz", price: 5 },
    { id: "large", name: "16 oz", price: 6 },
  ],
  components: [
    { id: "l1", itemId: null, subRecipeId: "espresso", unit: "shot", amounts: { small: 1, large: 2 } },
    { id: "l2", itemId: "milk", subRecipeId: null, unit: "ml", amounts: { small: 250, large: 350 } },
    { id: "l3", itemId: null, subRecipeId: "syrup", unit: "pump", amounts: { small: 2 } },
  ],
};
const croissants: CostRecipe = {
  id: "croissants",
  name: "Croissants",
  yieldQty: 12,
  yieldUnit: "each",
  variants: [{ id: "std", name: "Standard", price: 4 }],
  components: [{ id: "d", itemId: "dough", subRecipeId: null, unit: "each", amounts: { std: 12 } }],
};

const ctx: CostContext = {
  items: new Map(items.map((i) => [i.id, i])),
  recipes: new Map([espresso, syrup, latte, croissants].map((r) => [r.id, r])),
  units: customUnitMap([{ name: "pump", quantity: 7.5, unit: "ml" }]),
};

describe("addSaleUsage", () => {
  it("expands sizes and sub-recipes into item usage", () => {
    const out: Usage = new Map();
    addSaleUsage("latte", "small", 10, ctx, out);
    addSaleUsage("latte", "large", 5, ctx, out);
    expect(out.get("beans")).toBeCloseTo(10 * 18 + 5 * 36, 6);
    expect(out.get("milk")).toBeCloseTo(10 * 250 + 5 * 350, 6);
    // 10 × 2 pumps × 7.5 ml = 150 ml = 0.15 L of syrup → 150 g sugar
    expect(out.get("sugar")).toBeCloseTo(150, 6);
  });

  it("divides a counted batch into servings", () => {
    const out: Usage = new Map();
    addSaleUsage("croissants", null, 3, ctx, out);
    expect(out.get("dough")).toBeCloseTo(3, 6);
  });

  it("reports units it can't convert", () => {
    const bad: CostRecipe = {
      ...latte,
      id: "bad",
      components: [{ id: "x", itemId: "milk", subRecipeId: null, unit: "g", amounts: { small: 1 } }],
    };
    const problems = new Set<string>();
    const out: Usage = new Map();
    addSaleUsage("bad", "small", 1, { ...ctx, recipes: new Map([["bad", bad]]) }, out, problems);
    expect(out.size).toBe(0);
    expect([...problems][0]).toMatch(/Can't convert g to ml/);
  });
});

describe("computeVariance", () => {
  it("compares the closing count with what should be left", () => {
    // 10 L + 5 L received − 1 L wasted − 9 L sold = 5 L expected; counted 4 L
    const r = computeVariance({ start: 10000, received: 5000, wasted: 1000, used: 9000, end: 4000, unitCost: 0.001 });
    expect(r.expected).toBe(5000);
    expect(r.variance).toBe(-1000);
    expect(r.value).toBeCloseTo(-1, 6);
  });

  it("has no value without a price", () => {
    expect(computeVariance({ start: 1, received: 0, wasted: 0, used: 0, end: 1, unitCost: null }).value).toBeNull();
  });
});
