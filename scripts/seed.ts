/**
 * Seeds a fresh database with one location, common items and starter
 * recipes a new shop can edit. Run with `npm run db:seed` (wipes existing data).
 */
import { db } from "@/db";
import {
  componentAmounts,
  customUnits,
  items,
  locations,
  recipeComponents,
  recipes,
  recipeSteps,
  recipeVariants,
  recipeVersions,
  vendorItemPrices,
  vendorItems,
  vendors,
  type ItemCategory,
  type Weekday,
  type RecipeType,
} from "@/db/schema";
import { loadEdges } from "@/lib/recipes/edges";
import { writeRecipe } from "@/lib/recipes/mutations";
import type { RecipeInput } from "@/lib/recipes/validation";
import { convert, customUnitMap } from "@/lib/units";

type SeedItem = [
  name: string,
  category: ItemCategory,
  unit: string,
  allergens?: string[],
  costExempt?: boolean,
];

const ITEMS: SeedItem[] = [
  ["Espresso beans (house blend)", "ingredient", "g"],
  ["Cold brew coffee (coarse ground)", "ingredient", "g"],
  ["Whole milk", "ingredient", "ml", ["Dairy"]],
  ["Oat milk", "ingredient", "ml"],
  ["Almond milk", "ingredient", "ml", ["Tree nuts"]],
  ["Chai concentrate", "ingredient", "ml"],
  ["Granulated sugar", "ingredient", "g"],
  ["Pure vanilla extract", "ingredient", "ml"],
  ["Filtered water", "ingredient", "ml", [], true],
  ["Ice", "ingredient", "g", [], true],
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
  /** Menu price per size, in order. */
  prices?: (number | null)[];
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
    prices: [3.25],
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
    prices: [4.75, 5.25, 5.5],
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
    prices: [5.25, 5.75, 6.0],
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
    prices: [4.25, 4.75],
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
    prices: [4.75, 5.25],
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
    prices: [4.95, 5.45, 5.75],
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
    prices: [4.25],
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
    prices: [9.5],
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

// Sample suppliers and prices so costing works out of the box. All names,
// contacts and prices are illustrative; replace them with your own.
type SeedVendor = {
  name: string;
  repName: string;
  phone: string;
  email: string;
  orderDays: Weekday[];
  cutoffTime: string;
  deliveryDays: Weekday[];
  minimumOrder: number;
  paymentTerms: string;
  notes?: string;
};

const VENDORS: SeedVendor[] = [
  {
    name: "Example Roasting Co.",
    repName: "Sam Rivera",
    phone: "(555) 010-0142",
    email: "orders@example.com",
    orderDays: ["mon", "thu"],
    cutoffTime: "12:00",
    deliveryDays: ["tue", "fri"],
    minimumOrder: 150,
    paymentTerms: "Net 15",
    notes: "Roasts Monday and Thursday mornings. Ask about seasonal single origins.",
  },
  {
    name: "Valley Dairy Supply",
    repName: "Priya Shah",
    phone: "(555) 010-0178",
    email: "dispatch@example.net",
    orderDays: ["mon", "tue", "wed", "thu", "fri", "sat"],
    cutoffTime: "16:00",
    deliveryDays: ["tue", "thu", "sat"],
    minimumOrder: 75,
    paymentTerms: "Net 7",
    notes: "Driver arrives 6–7am. Leave the walk-in unlocked or text ahead.",
  },
  {
    name: "Metro Restaurant Supply",
    repName: "Jordan Lee",
    phone: "(555) 010-0115",
    email: "accounts@example.org",
    orderDays: ["wed"],
    cutoffTime: "17:00",
    deliveryDays: ["fri"],
    minimumOrder: 250,
    paymentTerms: "Net 30",
  },
  {
    name: "Bakehouse Wholesale",
    repName: "Alex Kim",
    phone: "(555) 010-0163",
    email: "wholesale@example.com",
    orderDays: ["sun", "wed"],
    cutoffTime: "14:00",
    deliveryDays: ["mon", "thu"],
    minimumOrder: 100,
    paymentTerms: "Net 15",
  },
  {
    name: "Fresh Produce Co.",
    repName: "Morgan Diaz",
    phone: "(555) 010-0190",
    email: "orders@example.net",
    orderDays: ["mon", "wed", "fri"],
    cutoffTime: "15:00",
    deliveryDays: ["tue", "thu", "sat"],
    minimumOrder: 50,
    paymentTerms: "COD",
  },
];

type SeedPack = {
  item: string;
  vendor: string;
  count: number;
  size: number;
  unit: string;
  price: number;
  sku?: string;
  preferred?: boolean;
  /** An earlier price, recorded 60 days ago, to show price history. */
  previousPrice?: number;
};

const PACKS: SeedPack[] = [
  { item: "Espresso beans (house blend)", vendor: "Example Roasting Co.", count: 1, size: 5, unit: "lb", price: 72, sku: "HB-5", previousPrice: 67.5 },
  { item: "Cold brew coffee (coarse ground)", vendor: "Example Roasting Co.", count: 1, size: 5, unit: "lb", price: 60, sku: "CB-5" },
  { item: "Whole milk", vendor: "Valley Dairy Supply", count: 4, size: 1, unit: "gal", price: 19.96, previousPrice: 18.76 },
  { item: "Oat milk", vendor: "Valley Dairy Supply", count: 12, size: 32, unit: "fl oz", price: 47.88, preferred: true, previousPrice: 44.88 },
  { item: "Oat milk", vendor: "Metro Restaurant Supply", count: 6, size: 64, unit: "fl oz", price: 46.5 },
  { item: "Almond milk", vendor: "Valley Dairy Supply", count: 12, size: 32, unit: "fl oz", price: 42 },
  { item: "Chai concentrate", vendor: "Metro Restaurant Supply", count: 6, size: 32, unit: "fl oz", price: 45 },
  { item: "Granulated sugar", vendor: "Metro Restaurant Supply", count: 1, size: 25, unit: "lb", price: 22.5 },
  { item: "Pure vanilla extract", vendor: "Metro Restaurant Supply", count: 1, size: 32, unit: "fl oz", price: 68 },
  { item: "Croissant dough (frozen)", vendor: "Bakehouse Wholesale", count: 60, size: 1, unit: "each", price: 72 },
  { item: "Sourdough bread", vendor: "Bakehouse Wholesale", count: 6, size: 20, unit: "slice", price: 36 },
  { item: "Eggs", vendor: "Fresh Produce Co.", count: 1, size: 15, unit: "dozen", price: 45 },
  { item: "Avocado", vendor: "Fresh Produce Co.", count: 48, size: 1, unit: "each", price: 62 },
  { item: "Lemon", vendor: "Fresh Produce Co.", count: 115, size: 1, unit: "each", price: 48 },
  { item: "Extra virgin olive oil", vendor: "Metro Restaurant Supply", count: 1, size: 3, unit: "L", price: 42 },
  { item: "Cup, 8 oz hot", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 68 },
  { item: "Cup, 12 oz hot", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 82 },
  { item: "Cup, 16 oz hot", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 95 },
  { item: "Lid, hot (8–20 oz)", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 55 },
  { item: "Cup, 16 oz cold", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 78 },
  { item: "Cup, 20 oz cold", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 92 },
  { item: "Lid, cold sip (16–24 oz)", vendor: "Metro Restaurant Supply", count: 1000, size: 1, unit: "each", price: 48 },
  { item: "Pastry bag", vendor: "Metro Restaurant Supply", count: 2000, size: 1, unit: "each", price: 40 },
  // Flaky sea salt and chili flakes are left unpriced on purpose, to show
  // how missing prices are flagged.
];

const CUSTOM_UNITS = [{ name: "pump", quantity: 7.5, unit: "ml" }];

async function main() {
  console.log("Clearing existing data…");
  await db.delete(vendorItemPrices);
  await db.delete(vendorItems);
  await db.delete(vendors);
  await db.delete(customUnits);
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
      ITEMS.map(([name, category, unit, allergens = [], costExempt = false]) => ({
        name,
        category,
        unit,
        allergens,
        costExempt,
      })),
    )
    .returning({ id: items.id, name: items.name });
  const itemId = new Map(itemRows.map((r) => [r.name, r.id]));
  const itemUnit = new Map(ITEMS.map(([name, , unit]) => [name, unit]));

  await db.insert(customUnits).values(CUSTOM_UNITS);
  const units = customUnitMap(CUSTOM_UNITS);

  const vendorRows = await db
    .insert(vendors)
    .values(VENDORS)
    .returning({ id: vendors.id, name: vendors.name });
  const vendorId = new Map(vendorRows.map((r) => [r.name, r.id]));

  const sixtyDaysAgo = new Date(Date.now() - 60 * 86_400_000);
  for (const p of PACKS) {
    const iid = itemId.get(p.item);
    const vid = vendorId.get(p.vendor);
    if (!iid || !vid) throw new Error(`Unknown item or vendor in pack: ${p.item} / ${p.vendor}`);
    const baseQty = convert(p.count * p.size, p.unit, itemUnit.get(p.item)!, units);
    if (baseQty === null) throw new Error(`Can't convert ${p.unit} for ${p.item}`);
    const [row] = await db
      .insert(vendorItems)
      .values({
        itemId: iid,
        vendorId: vid,
        sku: p.sku ?? "",
        packCount: p.count,
        innerSize: p.size,
        innerUnit: p.unit,
        baseQty,
        packPrice: p.price,
        preferred: p.preferred ?? false,
      })
      .returning({ id: vendorItems.id });
    if (p.previousPrice !== undefined) {
      await db
        .insert(vendorItemPrices)
        .values({ vendorItemId: row.id, price: p.previousPrice, recordedAt: sixtyDaysAgo });
    }
    await db.insert(vendorItemPrices).values({ vendorItemId: row.id, price: p.price });
  }
  const recipeId = new Map<string, string>();

  for (const r of RECIPES) {
    const sizes = r.sizes ?? ["Standard"];
    const variants = sizes.map((name, i) => ({
      id: crypto.randomUUID(),
      name,
      price: r.prices?.[i] ?? null,
    }));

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

  console.log(
    `Seeded ${ITEMS.length} items, ${VENDORS.length} vendors, ${PACKS.length} vendor prices and ${RECIPES.length} recipes.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
