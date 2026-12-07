/**
 * Seeds a fresh database with one location, common items and starter
 * recipes a new shop can edit. Run with `npm run db:seed` (wipes existing data).
 */
import { db } from "@/db";
import {
  componentAmounts,
  items,
  locations,
  recipeComponents,
  recipes,
  recipeSteps,
  recipeVariants,
  recipeVersions,
  type ItemCategory,
  type RecipeType,
} from "@/db/schema";
import { loadEdges } from "@/lib/recipes/edges";
import { writeRecipe } from "@/lib/recipes/mutations";
import type { RecipeInput } from "@/lib/recipes/validation";

type SeedItem = [name: string, category: ItemCategory, unit: string, allergens?: string[]];

const ITEMS: SeedItem[] = [
  ["Espresso beans (house blend)", "ingredient", "g"],
  ["Cold brew coffee (coarse ground)", "ingredient", "g"],
  ["Whole milk", "ingredient", "ml", ["Dairy"]],
  ["Oat milk", "ingredient", "ml"],
  ["Almond milk", "ingredient", "ml", ["Tree nuts"]],
  ["Chai concentrate", "ingredient", "ml"],
  ["Granulated sugar", "ingredient", "g"],
  ["Pure vanilla extract", "ingredient", "ml"],
  ["Filtered water", "ingredient", "ml"],
  ["Ice", "ingredient", "g"],
  ["Croissant dough (frozen)", "ingredient", "each", ["Wheat", "Dairy", "Egg"]],
  ["Eggs", "ingredient", "each", ["Egg"]],
  ["Sourdough bread", "ingredient", "slice", ["Wheat"]],
  ["Avocado", "ingredient", "each"],
  ["Lemon", "ingredient", "each"],
  ["Flaky sea salt", "ingredient", "g"],
  ["Chili flakes", "ingredient", "g"],
  ["Extra virgin olive oil", "ingredient", "ml"],
  ["Cup, 8 oz hot", "packaging", "each"],
  ["Cup, 12 oz hot", "packaging", "each"],
  ["Cup, 16 oz hot", "packaging", "each"],
  ["Lid, hot (8–20 oz)", "packaging", "each"],
  ["Cup, 16 oz cold", "packaging", "each"],
  ["Cup, 20 oz cold", "packaging", "each"],
  ["Lid, cold sip (16–24 oz)", "packaging", "each"],
  ["Demitasse (for here)", "packaging", "each"],
  ["Pastry bag", "packaging", "each"],
];

type Line = {
  item?: string;
  recipe?: string;
  unit: string;
  note?: string;
  /** One number for all sizes, or one per size in order. null = not used. */
  qty: number | (number | null)[];
};

type SeedRecipe = {
  name: string;
  type: RecipeType;
  category: string;
  description?: string;
  sizes?: string[];
  yieldQty?: number;
  yieldUnit?: string;
  prepMinutes?: number;
  notes?: string;
  lines: Line[];
  steps: string[];
};

// Ordered so sub-recipes exist before the recipes that use them.
const RECIPES: SeedRecipe[] = [
  {
    name: "Espresso (double shot)",
    type: "drink",
    category: "Espresso",
    description: "The base for every espresso drink. Dial in each morning.",
    yieldQty: 1,
    yieldUnit: "shot",
    notes:
      "Target: 18 g in, 36 g out, 27–30 seconds. Taste each morning and adjust the grind, not the dose.",
    lines: [{ item: "Espresso beans (house blend)", unit: "g", qty: 18 }],
    steps: [
      "Purge the group head and wipe the basket dry.",
      "Dose 18 g into the basket, distribute and tamp level.",
      "Lock in and start the shot immediately.",
      "Stop at 36 g in the cup, between 27 and 30 seconds.",
      "Serve within 10 seconds, or pour into the drink right away.",
    ],
  },
  {
    name: "House vanilla syrup",
    type: "batch",
    category: "Syrups",
    description: "Rich simple syrup with pure vanilla. Lasts 2 weeks refrigerated.",
    yieldQty: 1.6,
    yieldUnit: "L",
    prepMinutes: 20,
    notes: "Label with the date made and a use-by date 14 days out. 1 pump = 7.5 ml.",
    lines: [
      { item: "Granulated sugar", unit: "g", qty: 1000 },
      { item: "Filtered water", unit: "ml", qty: 1000 },
      { item: "Pure vanilla extract", unit: "ml", qty: 30 },
    ],
    steps: [
      "Combine sugar and water in a pot over medium heat.",
      "Stir until fully dissolved; don't let it boil.",
      "Remove from heat and stir in the vanilla.",
      "Cool to room temperature, then funnel into labeled pump bottles.",
    ],
  },
  {
    name: "Cold brew concentrate",
    type: "batch",
    category: "Cold coffee",
    description: "Full-immersion concentrate. Dilute 1:1 with water to serve.",
    yieldQty: 1.7,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Steep 16–18 hours. Keeps 7 days refrigerated.",
    lines: [
      { item: "Cold brew coffee (coarse ground)", unit: "g", qty: 454 },
      { item: "Filtered water", unit: "ml", qty: 2300 },
    ],
    steps: [
      "Add the coarse ground coffee to a clean filter bag in the brewing bucket.",
      "Pour the cold filtered water slowly, wetting all the grounds.",
      "Gently push down any dry pockets. Cover and label with the start time.",
      "Steep 16–18 hours at room temperature.",
      "Lift out the filter bag and let it drain; don't squeeze.",
      "Transfer to labeled containers and refrigerate.",
    ],
  },
  {
    name: "Latte",
    type: "drink",
    category: "Espresso",
    description: "Double espresso with steamed milk and a thin layer of microfoam.",
    sizes: ["12 oz hot", "16 oz hot", "16 oz iced"],
    notes:
      "Steam milk to 140–150°F. Sub any alt milk 1:1 (oat, almond). Iced: milk is poured cold, no steaming.",
    lines: [
      { recipe: "Espresso (double shot)", unit: "shot", qty: [1, 1, 1] },
      { item: "Whole milk", unit: "ml", qty: [270, 360, 240], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      { item: "Cup, 12 oz hot", unit: "each", qty: [1, null, null] },
      { item: "Cup, 16 oz hot", unit: "each", qty: [null, 1, null] },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: [1, 1, null] },
      { item: "Cup, 16 oz cold", unit: "each", qty: [null, null, 1] },
      { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: [null, null, 1] },
    ],
    steps: [
      "Pull a double shot into the cup.",
      "Hot: steam milk to 140–150°F with a small amount of foam, then pour.",
      "Iced: fill the cup with ice, add cold milk, then pour the shot over the top.",
      "Lid and hand off, calling the drink by name and size.",
    ],
  },
  {
    name: "Vanilla latte",
    type: "drink",
    category: "Espresso",
    description: "Our latte with house vanilla syrup.",
    sizes: ["12 oz hot", "16 oz hot", "16 oz iced"],
    notes: "Syrup goes in the cup before the shot so it mixes.",
    lines: [
      { recipe: "House vanilla syrup", unit: "pump", qty: [2, 3, 3] },
      { recipe: "Espresso (double shot)", unit: "shot", qty: [1, 1, 1] },
      { item: "Whole milk", unit: "ml", qty: [255, 340, 220], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      { item: "Cup, 12 oz hot", unit: "each", qty: [1, null, null] },
      { item: "Cup, 16 oz hot", unit: "each", qty: [null, 1, null] },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: [1, 1, null] },
      { item: "Cup, 16 oz cold", unit: "each", qty: [null, null, 1] },
      { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: [null, null, 1] },
    ],
    steps: [
      "Pump the vanilla syrup into the cup.",
      "Pull a double shot into the cup and swirl to combine.",
      "Hot: steam milk to 140–150°F and pour.",
      "Iced: add ice and cold milk.",
    ],
  },
  {
    name: "Cappuccino",
    type: "drink",
    category: "Espresso",
    description: "Equal parts espresso, steamed milk and dense foam.",
    sizes: ["8 oz hot", "12 oz hot"],
    lines: [
      { recipe: "Espresso (double shot)", unit: "shot", qty: [1, 1] },
      { item: "Whole milk", unit: "ml", qty: [150, 240], note: "or alt milk" },
      { item: "Cup, 8 oz hot", unit: "each", qty: [1, null] },
      { item: "Cup, 12 oz hot", unit: "each", qty: [null, 1] },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: [1, 1] },
    ],
    steps: [
      "Pull a double shot into the cup.",
      "Steam milk to 140–150°F, stretching longer for about 1 cm of foam.",
      "Pour, finishing with a dome of foam above the rim.",
    ],
  },
  {
    name: "Iced cold brew",
    type: "drink",
    category: "Cold coffee",
    sizes: ["16 oz iced", "20 oz iced"],
    notes: "Ask if they want room for milk.",
    lines: [
      { recipe: "Cold brew concentrate", unit: "ml", qty: [120, 150] },
      { item: "Filtered water", unit: "ml", qty: [120, 150] },
      { item: "Ice", unit: "g", qty: [180, 220] },
      { item: "Cup, 16 oz cold", unit: "each", qty: [1, null] },
      { item: "Cup, 20 oz cold", unit: "each", qty: [null, 1] },
      { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: 1 },
    ],
    steps: [
      "Fill the cup with ice.",
      "Add the concentrate, then the water.",
      "Lid and give it a gentle swirl.",
    ],
  },
  {
    name: "Chai latte",
    type: "drink",
    category: "Tea",
    sizes: ["12 oz hot", "16 oz hot", "16 oz iced"],
    lines: [
      { item: "Chai concentrate", unit: "ml", qty: [150, 200, 160] },
      { item: "Whole milk", unit: "ml", qty: [150, 200, 120], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      { item: "Cup, 12 oz hot", unit: "each", qty: [1, null, null] },
      { item: "Cup, 16 oz hot", unit: "each", qty: [null, 1, null] },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: [1, 1, null] },
      { item: "Cup, 16 oz cold", unit: "each", qty: [null, null, 1] },
      { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: [null, null, 1] },
    ],
    steps: [
      "Hot: steam the chai concentrate and milk together to 150°F.",
      "Iced: pour the concentrate and cold milk over ice and stir.",
    ],
  },
  {
    name: "Butter croissant",
    type: "food",
    category: "Pastry",
    description: "Bake-off from frozen dough. Proof overnight.",
    yieldQty: 12,
    yieldUnit: "each",
    prepMinutes: 30,
    notes: "Hold for sale up to 8 hours. Day-old croissants go to the staff shelf or waste log.",
    lines: [
      { item: "Croissant dough (frozen)", unit: "each", qty: 12 },
      { item: "Eggs", unit: "each", qty: 1, note: "for egg wash" },
    ],
    steps: [
      "Evening before: place frozen croissants on lined trays, 2 inches apart.",
      "Cover loosely and proof overnight at room temperature (8–10 hours).",
      "Morning: preheat the oven to 375°F.",
      "Brush with egg wash (1 egg beaten with 1 tbsp water).",
      "Bake 18–20 minutes until deep golden.",
      "Cool 10 minutes on the rack before moving to the case.",
    ],
  },
  {
    name: "Avocado toast",
    type: "food",
    category: "Toast",
    sizes: ["Standard"],
    notes: "Allergens: wheat. Gluten-free bread available on request (ask the customer about cross-contact).",
    lines: [
      { item: "Sourdough bread", unit: "slice", qty: 2 },
      { item: "Avocado", unit: "each", qty: 1 },
      { item: "Lemon", unit: "each", qty: 0.125, note: "juice of one wedge" },
      { item: "Extra virgin olive oil", unit: "ml", qty: 5 },
      { item: "Flaky sea salt", unit: "g", qty: 1 },
      { item: "Chili flakes", unit: "g", qty: 0.5 },
    ],
    steps: [
      "Toast the sourdough until golden and crisp at the edges.",
      "Mash the avocado with lemon juice and a pinch of salt.",
      "Spread evenly to the edges of both slices.",
      "Finish with olive oil, flaky salt and chili flakes.",
    ],
  },
];

async function main() {
  console.log("Clearing existing data…");
  await db.delete(componentAmounts);
  await db.delete(recipeComponents);
  await db.delete(recipeVariants);
  await db.delete(recipeSteps);
  await db.delete(recipeVersions);
  await db.delete(recipes);
  await db.delete(items);
  await db.delete(locations);

  await db.insert(locations).values({ name: "Main shop" });

  const itemRows = await db
    .insert(items)
    .values(
      ITEMS.map(([name, category, unit, allergens = []]) => ({
        name,
        category,
        unit,
        allergens,
      })),
    )
    .returning({ id: items.id, name: items.name });
  const itemId = new Map(itemRows.map((r) => [r.name, r.id]));
  const recipeId = new Map<string, string>();

  for (const r of RECIPES) {
    const sizes = r.sizes ?? ["Standard"];
    const variants = sizes.map((name) => ({ id: crypto.randomUUID(), name }));

    const input: RecipeInput = {
      name: r.name,
      type: r.type,
      category: r.category,
      description: r.description ?? "",
      yieldQty: r.yieldQty ?? null,
      yieldUnit: r.yieldUnit ?? null,
      prepMinutes: r.prepMinutes ?? null,
      notes: r.notes ?? "",
      status: "active",
      changeNote: "Starter recipe",
      variants,
      components: r.lines.map((line) => {
        const qtys = Array.isArray(line.qty)
          ? line.qty
          : variants.map(() => line.qty as number);
        const amounts: Record<string, number> = {};
        variants.forEach((v, i) => {
          const q = qtys[i];
          if (q !== null && q !== undefined) amounts[v.id] = q;
        });
        const iid = line.item ? itemId.get(line.item) : undefined;
        const rid = line.recipe ? recipeId.get(line.recipe) : undefined;
        if (line.item && !iid) throw new Error(`Unknown item ${line.item}`);
        if (line.recipe && !rid) throw new Error(`Unknown recipe ${line.recipe}`);
        return {
          id: crypto.randomUUID(),
          itemId: iid ?? null,
          subRecipeId: rid ?? null,
          unit: line.unit,
          note: line.note ?? "",
          amounts,
        };
      }),
      steps: r.steps.map((text) => ({ id: crypto.randomUUID(), text })),
    };

    const id = await writeRecipe(db, input, {
      changedBy: "Setup",
      edges: await loadEdges(),
    });
    recipeId.set(r.name, id);
  }

  console.log(`Seeded ${ITEMS.length} items and ${RECIPES.length} recipes.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
