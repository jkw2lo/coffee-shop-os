import { describe, expect, it } from "vitest";
import { DESIGN_KINDS } from "@/db/schema";
import { balanceColumns, buildMenuSections, defaultDesign, designSchemas, parseDesign, wrapText, type MenuRecipe } from "./designs";
import { brandKitSchema, defaultKit, initialsOf, textOn } from "./kit";

const ctx = { tagline: "Good coffee", website: "x.com", instagram: "@x", phone: "", email: "", address: "", owner: "Casey" };

describe("design defaults", () => {
  it("are valid for every kind", () => {
    for (const kind of DESIGN_KINDS) {
      expect(designSchemas[kind].safeParse(defaultDesign(kind, ctx)).success, kind).toBe(true);
    }
  });

  it("fill in options a saved design is missing", () => {
    const res = parseDesign("cup", { pattern: "dots" }, defaultDesign("cup", ctx));
    expect(res.success && res.data).toMatchObject({ pattern: "dots", body: "primary" });
  });

  it("the default kit is valid", () => {
    expect(brandKitSchema.safeParse(defaultKit("Main shop")).success).toBe(true);
  });
});

describe("kit helpers", () => {
  it("makes initials that skip filler words", () => {
    expect(initialsOf("The Daily Grind Coffee")).toBe("DG");
    expect(initialsOf("Café Lumen")).toBe("L");
    expect(initialsOf("Coffee")).toBe("C");
  });

  it("picks readable text colours", () => {
    expect(textOn("#3e261c")).toBe("#ffffff");
    expect(textOn("#f7f1ea")).toBe("#111111");
  });
});

const recipe = (id: string, category: string, sizes: [string, number | null][]): MenuRecipe => ({
  id,
  name: id,
  category,
  description: "",
  sizes: sizes.map(([name, price]) => ({ name, price })),
});

describe("buildMenuSections", () => {
  const recipes = [
    recipe("Latte", "Espresso", [["12 oz", 4.75], ["16 oz", 5.25]]),
    recipe("Cortado", "Espresso", [["4.5 oz", 3.75]]),
    recipe("Croissant", "Pastry", [["Standard", 4.25]]),
    recipe("Vanilla syrup", "Syrups", [["Standard", null]]),
  ];

  it("groups by category, leaves out unpriced recipes and uses size columns", () => {
    const sections = buildMenuSections(recipes, { categories: [], hidden: [] });
    expect(sections.map((s) => s.title)).toEqual(["Espresso", "Pastry"]);
    expect(sections[0].columns).toEqual(["12 oz", "16 oz", "4.5 oz"]);
    expect(sections[0].items[1].prices).toEqual([null, null, 3.75]);
    expect(sections[1].columns).toEqual([]);
    expect(sections[1].items[0].prices).toEqual([4.25]);
  });

  it("follows the chosen category order and hides recipes", () => {
    const sections = buildMenuSections(recipes, { categories: ["Pastry", "Espresso"], hidden: ["Cortado"] });
    expect(sections.map((s) => s.title)).toEqual(["Pastry", "Espresso"]);
    expect(sections[1].items.map((i) => i.id)).toEqual(["Latte"]);
    expect(sections[1].columns).toEqual(["12 oz", "16 oz"]);
  });
});

describe("layout helpers", () => {
  it("balances sections across columns", () => {
    const s = (n: number) => ({ items: new Array(n).fill(0) });
    const cols = balanceColumns([s(6), s(2), s(5), s(3)], 2);
    expect(cols.map((c) => c.length)).toEqual([2, 2]);
  });

  it("wraps text and trims overflow", () => {
    expect(wrapText("one two three four", 9)).toEqual(["one two", "three", "four"]);
    expect(wrapText("a b c d e f", 1, 2)).toEqual(["a", "…"]);
  });
});
