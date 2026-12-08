import { describe, expect, it } from "vitest";
import { convert } from "@/core/units";
import { planStarterRecipes, RECIPE_TEMPLATES, TEMPLATE_GROUPS, TEMPLATE_ITEMS } from "./recipe-templates";

describe("starter recipe templates", () => {
  it("only use items and sub-recipes the library defines", () => {
    const names = new Set(RECIPE_TEMPLATES.map((t) => t.name));
    for (const t of RECIPE_TEMPLATES) {
      for (const line of t.lines) {
        if (line.item) expect(TEMPLATE_ITEMS[line.item], `${t.name}: ${line.item}`).toBeDefined();
        if (line.recipe) expect(names.has(line.recipe), `${t.name}: ${line.recipe}`).toBe(true);
        if (Array.isArray(line.qty)) expect(line.qty).toHaveLength((t.sizes ?? ["Standard"]).length);
      }
    }
  });

  it("measure items in units that convert to the item's own unit", () => {
    for (const t of RECIPE_TEMPLATES) {
      for (const line of t.lines) {
        if (!line.item) continue;
        expect(convert(1, line.unit, TEMPLATE_ITEMS[line.item].unit), `${t.name}: ${line.item}`).not.toBeNull();
      }
    }
  });

  it("list every template in exactly one picker group", () => {
    const grouped = TEMPLATE_GROUPS.flatMap((g) => g.names).sort();
    expect(grouped).toEqual(RECIPE_TEMPLATES.map((t) => t.name).sort());
  });
});

describe("planStarterRecipes", () => {
  it("adds the sub-recipes a drink needs, before the drink", () => {
    const plan = planStarterRecipes(["Vanilla latte"], [], []);
    expect(plan.create.map((t) => t.name)).toEqual([
      "House vanilla syrup",
      "Espresso (double shot)",
      "Vanilla latte",
    ]);
    expect(plan.addedForYou).toEqual(["House vanilla syrup", "Espresso (double shot)"]);
    expect(plan.newItems).toContain("Pure vanilla extract");
  });

  it("skips recipes and items the shop already has, ignoring case", () => {
    const plan = planStarterRecipes(["Latte", "Cappuccino"], ["espresso (Double Shot)"], ["WHOLE MILK"]);
    expect(plan.create.map((t) => t.name)).toEqual(["Latte", "Cappuccino"]);
    expect(plan.existing).toEqual(["Espresso (double shot)"]);
    expect(plan.newItems).not.toContain("Whole milk");
    expect(plan.newItems).not.toContain("Espresso beans (house blend)");
  });

  it("creates each recipe once when several drinks share it", () => {
    const plan = planStarterRecipes(["Mocha", "Hot chocolate", "Chocolate sauce"], [], []);
    expect(plan.create.filter((t) => t.name === "Chocolate sauce")).toHaveLength(1);
    expect(plan.addedForYou).toEqual(["Espresso (double shot)"]);
  });
});
