import { describe, expect, it } from "vitest";
import {
  costRecipe,
  itemUnitCost,
  type CostContext,
  type CostItem,
  type CostRecipe,
} from "./costing";
import { customUnitMap } from "./units";

function ctx(items: CostItem[], recipes: CostRecipe[]): CostContext {
  return {
    items: new Map(items.map((i) => [i.id, i])),
    recipes: new Map(recipes.map((r) => [r.id, r])),
    units: customUnitMap([{ name: "pump", quantity: 7.5, unit: "ml" }]),
  };
}

const beans: CostItem = { id: "beans", name: "Beans", unit: "g", unitCost: 0.02 }; // $20/kg
const milk: CostItem = { id: "milk", name: "Milk", unit: "ml", unitCost: 0.001 }; // $1/L
const sugar: CostItem = { id: "sugar", name: "Sugar", unit: "g", unitCost: 0.002 };
const cup: CostItem = { id: "cup", name: "Cup", unit: "each", unitCost: 0.1 };
const unpriced: CostItem = { id: "honey", name: "Honey", unit: "g", unitCost: null };

const espresso: CostRecipe = {
  id: "espresso",
  name: "Espresso",
  yieldQty: 1,
  yieldUnit: "shot",
  variants: [{ id: "e1", name: "Standard", price: 3 }],
  components: [{ id: "c1", itemId: "beans", subRecipeId: null, unit: "g", amounts: { e1: 18 } }],
};

const syrup: CostRecipe = {
  id: "syrup",
  name: "Syrup",
  yieldQty: 1,
  yieldUnit: "L",
  variants: [{ id: "s1", name: "Standard", price: null }],
  components: [
    { id: "c2", itemId: "sugar", subRecipeId: null, unit: "kg", amounts: { s1: 1 } },
  ],
};

const latte: CostRecipe = {
  id: "latte",
  name: "Latte",
  yieldQty: null,
  yieldUnit: null,
  variants: [
    { id: "small", name: "12 oz", price: 5 },
    { id: "large", name: "16 oz", price: null },
  ],
  components: [
    { id: "l1", itemId: null, subRecipeId: "espresso", unit: "shot", amounts: { small: 1, large: 1 } },
    { id: "l2", itemId: "milk", subRecipeId: null, unit: "ml", amounts: { small: 250, large: 350 } },
    { id: "l3", itemId: null, subRecipeId: "syrup", unit: "pump", amounts: { small: 2 } },
    { id: "l4", itemId: "cup", subRecipeId: null, unit: "each", amounts: { small: 1, large: 1 } },
  ],
};

describe("costRecipe", () => {
  const c = ctx([beans, milk, sugar, cup, unpriced], [espresso, syrup, latte]);

  it("costs items through unit conversion and sub-recipes", () => {
    const result = costRecipe("latte", c)!;
    const small = result.variants.find((v) => v.variantId === "small")!;
    // espresso 18 g × $0.02 = 0.36; milk 250 × 0.001 = 0.25;
    // syrup 2 pumps = 15 ml = 0.015 L × $2.00/L = 0.03; cup 0.10
    expect(small.costPerServing).toBeCloseTo(0.74, 6);
    expect(small.complete).toBe(true);
    expect(small.margin).toBeCloseTo((5 - 0.74) / 5, 6);
    expect(small.costRatio).toBeCloseTo(0.148, 6);
  });

  it("skips ingredients a size doesn't use", () => {
    const large = costRecipe("latte", c)!.variants.find((v) => v.variantId === "large")!;
    expect(large.lines).toHaveLength(3);
    expect(large.costPerServing).toBeCloseTo(0.36 + 0.35 + 0.1, 6);
    expect(large.margin).toBeNull();
  });

  it("flags unpriced items and keeps the rest of the total", () => {
    const toast: CostRecipe = {
      id: "toast",
      name: "Toast",
      yieldQty: null,
      yieldUnit: null,
      variants: [{ id: "t", name: "Standard", price: 8 }],
      components: [
        { id: "a", itemId: "honey", subRecipeId: null, unit: "g", amounts: { t: 10 } },
        { id: "b", itemId: "cup", subRecipeId: null, unit: "each", amounts: { t: 1 } },
      ],
    };
    const v = costRecipe("toast", ctx([unpriced, cup], [toast]))!.variants[0];
    expect(v.complete).toBe(false);
    expect(v.costPerServing).toBeCloseTo(0.1, 6);
    expect(v.lines[0].problem).toMatch(/No price for Honey/);
  });

  it("flags units that can't convert", () => {
    const bad: CostRecipe = {
      ...latte,
      id: "bad",
      components: [{ id: "x", itemId: "milk", subRecipeId: null, unit: "g", amounts: { small: 10 } }],
    };
    const v = costRecipe("bad", ctx([milk], [bad]))!.variants[0];
    expect(v.complete).toBe(false);
    expect(v.lines[0].problem).toMatch(/Can't convert g to ml/);
  });

  it("divides a counted batch into servings", () => {
    const croissants: CostRecipe = {
      id: "croissants",
      name: "Croissants",
      yieldQty: 12,
      yieldUnit: "each",
      variants: [{ id: "std", name: "Standard", price: 4 }],
      components: [{ id: "d", itemId: "cup", subRecipeId: null, unit: "each", amounts: { std: 12 } }],
    };
    const v = costRecipe("croissants", ctx([cup], [croissants]))!.variants[0];
    expect(v.batchCost).toBeCloseTo(1.2, 6);
    expect(v.servings).toBe(12);
    expect(v.costPerServing).toBeCloseTo(0.1, 6);
  });

  it("survives a sub-recipe loop", () => {
    const a: CostRecipe = {
      id: "a",
      name: "A",
      yieldQty: 1,
      yieldUnit: "batch",
      variants: [{ id: "v", name: "Standard", price: null }],
      components: [{ id: "x", itemId: null, subRecipeId: "b", unit: "batch", amounts: { v: 1 } }],
    };
    const b: CostRecipe = {
      ...a,
      id: "b",
      name: "B",
      components: [{ id: "y", itemId: null, subRecipeId: "a", unit: "batch", amounts: { v: 1 } }],
    };
    const v = costRecipe("a", ctx([], [a, b]))!.variants[0];
    expect(v.complete).toBe(false);
  });
});

describe("itemUnitCost", () => {
  it("uses the preferred pack", () => {
    expect(
      itemUnitCost([
        { baseQty: 1000, packPrice: 5, preferred: false },
        { baseQty: 1000, packPrice: 8, preferred: true },
      ]),
    ).toBeCloseTo(0.008, 9);
  });

  it("falls back to the cheapest per unit", () => {
    expect(
      itemUnitCost([
        { baseQty: 1000, packPrice: 5, preferred: false },
        { baseQty: 5000, packPrice: 20, preferred: false },
      ]),
    ).toBeCloseTo(0.004, 9);
  });

  it("is null with no packs", () => {
    expect(itemUnitCost([])).toBeNull();
  });
});
