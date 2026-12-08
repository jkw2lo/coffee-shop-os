import type { ItemCategory, RecipeType } from "@/db/schema";
import type { WeatherSeason } from "@/core/menus/seasons";

/**
 * A starter library of common café recipes with typical amounts. Shops pick
 * the ones they serve, then adjust amounts and prices to match their own.
 * Framework-free, so it can be planned and tested without a database.
 */

export type TemplateItem = {
  category: ItemCategory;
  unit: string;
  allergens?: string[];
  costExempt?: boolean;
};

/** Every ingredient and packaging item the templates use, keyed by name. */
export const TEMPLATE_ITEMS: Record<string, TemplateItem> = {
  "Espresso beans (house blend)": { category: "ingredient", unit: "g" },
  "Decaf espresso beans": { category: "ingredient", unit: "g" },
  "Cold brew coffee (coarse ground)": { category: "ingredient", unit: "g" },
  "Drip coffee beans": { category: "ingredient", unit: "g" },
  "Whole milk": { category: "ingredient", unit: "ml", allergens: ["Dairy"] },
  "Oat milk": { category: "ingredient", unit: "ml" },
  "Chai concentrate": { category: "ingredient", unit: "ml" },
  "Matcha powder": { category: "ingredient", unit: "g" },
  "Cocoa powder": { category: "ingredient", unit: "g" },
  "Granulated sugar": { category: "ingredient", unit: "g" },
  "Pure vanilla extract": { category: "ingredient", unit: "ml" },
  "Black tea bags": { category: "ingredient", unit: "each" },
  "Filtered water": { category: "ingredient", unit: "ml", costExempt: true },
  Ice: { category: "ingredient", unit: "g", costExempt: true },
  "Cup, 8 oz hot": { category: "packaging", unit: "each" },
  "Cup, 12 oz hot": { category: "packaging", unit: "each" },
  "Cup, 16 oz hot": { category: "packaging", unit: "each" },
  "Lid, hot (8–20 oz)": { category: "packaging", unit: "each" },
  "Cup, 16 oz cold": { category: "packaging", unit: "each" },
  "Cup, 20 oz cold": { category: "packaging", unit: "each" },
  "Lid, cold sip (16–24 oz)": { category: "packaging", unit: "each" },
  "Pumpkin puree": { category: "ingredient", unit: "g" },
  "Pumpkin pie spice": { category: "ingredient", unit: "g" },
  "Maple syrup": { category: "ingredient", unit: "ml" },
  "Peppermint extract": { category: "ingredient", unit: "ml" },
  "Brown sugar": { category: "ingredient", unit: "g" },
  "Ground ginger": { category: "ingredient", unit: "g" },
  "Ground cinnamon": { category: "ingredient", unit: "g" },
  "Dried culinary lavender": { category: "ingredient", unit: "g" },
  Honey: { category: "ingredient", unit: "ml" },
  "Tonic water": { category: "ingredient", unit: "ml" },
  Lemonade: { category: "ingredient", unit: "ml" },
};

export type TemplateLine = {
  item?: string;
  recipe?: string;
  unit: string;
  note?: string;
  /** One number for all sizes, or one per size in order. null = not used in that size. */
  qty: number | (number | null)[];
};

export type RecipeTemplate = {
  name: string;
  type: RecipeType;
  category: string;
  /** Short line shown in the picker. */
  blurb: string;
  description?: string;
  sizes?: string[];
  prices?: (number | null)[];
  yieldQty?: number;
  yieldUnit?: string;
  prepMinutes?: number;
  notes?: string;
  lines: TemplateLine[];
  steps: string[];
  /** Seasonal specials are suggested when their season comes round. */
  season?: WeatherSeason;
};

const HOT_12_16 = ["12 oz hot", "16 oz hot"];
const HOT_ICED = ["12 oz hot", "16 oz hot", "16 oz iced"];
const hotIcedPackaging: TemplateLine[] = [
  { item: "Cup, 12 oz hot", unit: "each", qty: [1, null, null] },
  { item: "Cup, 16 oz hot", unit: "each", qty: [null, 1, null] },
  { item: "Lid, hot (8–20 oz)", unit: "each", qty: [1, 1, null] },
  { item: "Cup, 16 oz cold", unit: "each", qty: [null, null, 1] },
  { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: [null, null, 1] },
];
const hotPackaging: TemplateLine[] = [
  { item: "Cup, 12 oz hot", unit: "each", qty: [1, null] },
  { item: "Cup, 16 oz hot", unit: "each", qty: [null, 1] },
  { item: "Lid, hot (8–20 oz)", unit: "each", qty: 1 },
];
const coldPackaging: TemplateLine[] = [
  { item: "Cup, 16 oz cold", unit: "each", qty: [1, null] },
  { item: "Cup, 20 oz cold", unit: "each", qty: [null, 1] },
  { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: 1 },
];
const SHOT = "Espresso (double shot)";

export const RECIPE_TEMPLATES: RecipeTemplate[] = [
  // ── Bases and batches (added automatically when a drink needs them) ──
  {
    name: SHOT,
    type: "drink",
    category: "Espresso",
    blurb: "18 g in, 36 g out. The base for every espresso drink.",
    description: "The base for every espresso drink. Dial in each morning.",
    prices: [3.25],
    yieldQty: 1,
    yieldUnit: "shot",
    notes: "Target: 18 g in, 36 g out, 27–30 seconds. Adjust the grind, not the dose.",
    lines: [{ item: "Espresso beans (house blend)", unit: "g", qty: 18 }],
    steps: [
      "Purge the group head and wipe the basket dry.",
      "Dose 18 g into the basket, distribute and tamp level.",
      "Lock in and start the shot immediately.",
      "Stop at 36 g in the cup, between 27 and 30 seconds.",
    ],
  },
  {
    name: "Decaf espresso (double shot)",
    type: "drink",
    category: "Espresso",
    blurb: "Same recipe with decaf beans.",
    prices: [3.25],
    yieldQty: 1,
    yieldUnit: "shot",
    lines: [{ item: "Decaf espresso beans", unit: "g", qty: 18 }],
    steps: ["Dose 18 g of decaf, tamp and pull to 36 g in 27–30 seconds."],
  },
  {
    name: "Simple syrup",
    type: "batch",
    category: "Syrups",
    blurb: "1:1 sugar and water, for iced drinks.",
    yieldQty: 1.6,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Label with the date made. Keeps 4 weeks refrigerated.",
    lines: [
      { item: "Granulated sugar", unit: "g", qty: 1000 },
      { item: "Filtered water", unit: "ml", qty: 1000 },
    ],
    steps: [
      "Combine sugar and water in a pot over medium heat.",
      "Stir until dissolved; don't let it boil.",
      "Cool, then funnel into labeled pump bottles.",
    ],
  },
  {
    name: "House vanilla syrup",
    type: "batch",
    category: "Syrups",
    blurb: "Simple syrup with pure vanilla.",
    yieldQty: 1.6,
    yieldUnit: "L",
    prepMinutes: 20,
    notes: "Label with the date made and a use-by 14 days out.",
    lines: [
      { item: "Granulated sugar", unit: "g", qty: 1000 },
      { item: "Filtered water", unit: "ml", qty: 1000 },
      { item: "Pure vanilla extract", unit: "ml", qty: 30 },
    ],
    steps: [
      "Combine sugar and water in a pot over medium heat.",
      "Stir until dissolved; don't let it boil.",
      "Off the heat, stir in the vanilla.",
      "Cool, then funnel into labeled pump bottles.",
    ],
  },
  {
    name: "Chocolate sauce",
    type: "batch",
    category: "Syrups",
    blurb: "Cocoa, sugar and water, for mochas and hot chocolate.",
    yieldQty: 1,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Keeps 2 weeks refrigerated. Shake before using.",
    lines: [
      { item: "Cocoa powder", unit: "g", qty: 200 },
      { item: "Granulated sugar", unit: "g", qty: 400 },
      { item: "Filtered water", unit: "ml", qty: 500 },
    ],
    steps: [
      "Whisk cocoa and sugar together in a pot.",
      "Whisk in the water and bring to a simmer, stirring.",
      "Simmer 2 minutes until glossy, then cool and bottle.",
    ],
  },
  {
    name: "Cold brew concentrate",
    type: "batch",
    category: "Cold coffee",
    blurb: "Steeped 16–18 hours. Dilute 1:1 to serve.",
    yieldQty: 1.7,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Keeps 7 days refrigerated.",
    lines: [
      { item: "Cold brew coffee (coarse ground)", unit: "g", qty: 454 },
      { item: "Filtered water", unit: "ml", qty: 2300 },
    ],
    steps: [
      "Add the coarse coffee to a filter bag in the brewing bucket.",
      "Pour cold filtered water slowly, wetting all the grounds.",
      "Cover, label with the start time, and steep 16–18 hours.",
      "Lift out the bag and let it drain; don't squeeze.",
      "Transfer to labeled containers and refrigerate.",
    ],
  },
  // ── Espresso drinks ──
  {
    name: "Americano",
    type: "drink",
    category: "Espresso",
    blurb: "Double shot topped with hot water.",
    sizes: HOT_ICED,
    prices: [3.75, 4.25, 4.25],
    lines: [
      { recipe: SHOT, unit: "shot", qty: [1, 1.5, 1.5] },
      { item: "Filtered water", unit: "ml", qty: [270, 360, 180] },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Hot: fill the cup with hot water, then pull the shots on top to keep the crema.",
      "Iced: fill with ice and cold water, then add the shots.",
    ],
  },
  {
    name: "Latte",
    type: "drink",
    category: "Espresso",
    blurb: "Double shot with steamed milk and a thin layer of foam.",
    sizes: HOT_ICED,
    prices: [4.75, 5.25, 5.5],
    notes: "Steam milk to 140–150°F. Sub any alt milk 1:1.",
    lines: [
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [270, 360, 240], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Pull a double shot into the cup.",
      "Hot: steam milk to 140–150°F with a little foam, then pour.",
      "Iced: fill with ice and cold milk, then pour the shot over the top.",
    ],
  },
  {
    name: "Vanilla latte",
    type: "drink",
    category: "Espresso",
    blurb: "Latte with house vanilla syrup.",
    sizes: HOT_ICED,
    prices: [5.25, 5.75, 6.0],
    notes: "Syrup goes in before the shot so it mixes. 15 ml is about 2 pumps.",
    lines: [
      { recipe: "House vanilla syrup", unit: "ml", qty: [15, 22.5, 22.5] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [255, 340, 220], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Pump the vanilla syrup into the cup.",
      "Pull a double shot into the cup and swirl.",
      "Hot: steam milk to 140–150°F and pour. Iced: add ice and cold milk.",
    ],
  },
  {
    name: "Cappuccino",
    type: "drink",
    category: "Espresso",
    blurb: "Espresso, steamed milk and a thick cap of foam.",
    sizes: ["8 oz hot", "12 oz hot"],
    prices: [4.25, 4.75],
    lines: [
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [150, 240], note: "or alt milk" },
      { item: "Cup, 8 oz hot", unit: "each", qty: [1, null] },
      { item: "Cup, 12 oz hot", unit: "each", qty: [null, 1] },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: 1 },
    ],
    steps: [
      "Pull a double shot into the cup.",
      "Steam milk to 140–150°F, stretching longer for about 1 cm of foam.",
      "Pour, finishing with a dome of foam.",
    ],
  },
  {
    name: "Flat white",
    type: "drink",
    category: "Espresso",
    blurb: "Small, strong and silky: espresso with velvety microfoam.",
    sizes: ["8 oz hot"],
    prices: [4.5],
    lines: [
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: 150, note: "or alt milk" },
      { item: "Cup, 8 oz hot", unit: "each", qty: 1 },
      { item: "Lid, hot (8–20 oz)", unit: "each", qty: 1 },
    ],
    steps: [
      "Pull a double shot into the cup.",
      "Steam milk with very little air for a thin, glossy microfoam.",
      "Pour low and steady; finish with simple latte art.",
    ],
  },
  {
    name: "Cortado",
    type: "drink",
    category: "Espresso",
    blurb: "Equal parts espresso and warm milk.",
    sizes: ["4.5 oz"],
    prices: [3.75],
    lines: [
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: 60, note: "or alt milk" },
    ],
    steps: ["Pull a double shot into a cortado glass.", "Add an equal amount of lightly steamed milk."],
  },
  {
    name: "Mocha",
    type: "drink",
    category: "Espresso",
    blurb: "Latte with chocolate sauce.",
    sizes: HOT_ICED,
    prices: [5.5, 6.0, 6.25],
    lines: [
      { recipe: "Chocolate sauce", unit: "ml", qty: [30, 45, 45] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [240, 320, 200], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Add the chocolate sauce to the cup.",
      "Pull a double shot into the cup and stir to combine.",
      "Hot: steam milk and pour. Iced: add ice and cold milk.",
    ],
  },
  // ── Brewed and cold ──
  {
    name: "Drip coffee",
    type: "drink",
    category: "Brewed",
    blurb: "Batch brew at about 60 g per litre.",
    sizes: HOT_12_16,
    prices: [3.0, 3.5],
    notes: "Brew at 60 g per litre. Hold no longer than 30 minutes.",
    lines: [
      { item: "Drip coffee beans", unit: "g", qty: [21, 28] },
      { item: "Filtered water", unit: "ml", qty: [355, 475] },
      ...hotPackaging,
    ],
    steps: ["Pour from the current batch.", "Check the brew time label; dump and rebrew after 30 minutes."],
  },
  {
    name: "Iced cold brew",
    type: "drink",
    category: "Cold coffee",
    blurb: "Concentrate, water and ice.",
    sizes: ["16 oz iced", "20 oz iced"],
    prices: [4.75, 5.25],
    notes: "Ask if they want room for milk.",
    lines: [
      { recipe: "Cold brew concentrate", unit: "ml", qty: [120, 150] },
      { item: "Filtered water", unit: "ml", qty: [120, 150] },
      { item: "Ice", unit: "g", qty: [180, 220] },
      ...coldPackaging,
    ],
    steps: ["Fill the cup with ice.", "Add the concentrate, then the water.", "Lid and swirl."],
  },
  // ── Tea and other ──
  {
    name: "Chai latte",
    type: "drink",
    category: "Tea",
    blurb: "Chai concentrate and steamed milk.",
    sizes: HOT_ICED,
    prices: [4.95, 5.45, 5.75],
    lines: [
      { item: "Chai concentrate", unit: "ml", qty: [150, 200, 160] },
      { item: "Whole milk", unit: "ml", qty: [150, 200, 120], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Hot: steam the chai concentrate and milk together to 150°F.",
      "Iced: pour concentrate and cold milk over ice and stir.",
    ],
  },
  {
    name: "Matcha latte",
    type: "drink",
    category: "Tea",
    blurb: "Whisked matcha with steamed or iced milk.",
    sizes: HOT_ICED,
    prices: [5.25, 5.75, 6.0],
    notes: "Sift the matcha to avoid clumps. Sweeten with simple syrup on request.",
    lines: [
      { item: "Matcha powder", unit: "g", qty: [3, 4, 4] },
      { item: "Filtered water", unit: "ml", qty: 60, note: "about 175°F" },
      { item: "Oat milk", unit: "ml", qty: [240, 320, 200], note: "or any milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Sift the matcha into a bowl and whisk with the warm water until frothy.",
      "Hot: steam the milk and pour over the matcha.",
      "Iced: fill with ice and milk, then pour the matcha on top.",
    ],
  },
  {
    name: "Hot tea",
    type: "drink",
    category: "Tea",
    blurb: "Tea bag and hot water.",
    sizes: HOT_12_16,
    prices: [2.75, 3.25],
    lines: [
      { item: "Black tea bags", unit: "each", qty: 1, note: "or guest's choice" },
      { item: "Filtered water", unit: "ml", qty: [355, 475] },
      ...hotPackaging,
    ],
    steps: ["Add the tea bag to the cup and fill with hot water.", "Tell the guest the steep time (3–5 min)."],
  },
  {
    name: "Hot chocolate",
    type: "drink",
    category: "Other",
    blurb: "Chocolate sauce and steamed milk.",
    sizes: HOT_12_16,
    prices: [4.25, 4.75],
    lines: [
      { recipe: "Chocolate sauce", unit: "ml", qty: [45, 60] },
      { item: "Whole milk", unit: "ml", qty: [300, 400], note: "or alt milk" },
      ...hotPackaging,
    ],
    steps: ["Add the chocolate sauce to the cup.", "Steam the milk to 150°F, pour and stir."],
  },
  // ── Seasonal specials ──
  {
    name: "Pumpkin spice sauce",
    type: "batch",
    category: "Syrups",
    season: "fall",
    blurb: "Real pumpkin, sugar and warm spices.",
    yieldQty: 0.8,
    yieldUnit: "L",
    prepMinutes: 20,
    notes: "Keeps 7 days refrigerated. Shake before using.",
    lines: [
      { item: "Pumpkin puree", unit: "g", qty: 425 },
      { item: "Granulated sugar", unit: "g", qty: 300 },
      { item: "Pumpkin pie spice", unit: "g", qty: 10 },
      { item: "Filtered water", unit: "ml", qty: 250 },
    ],
    steps: [
      "Whisk everything together in a pot over medium heat.",
      "Simmer 5 minutes, stirring, until smooth and glossy.",
      "Cool, then funnel into a labeled squeeze bottle.",
    ],
  },
  {
    name: "Pumpkin spice latte",
    type: "drink",
    category: "Seasonal",
    season: "fall",
    blurb: "The autumn classic, with house pumpkin sauce.",
    sizes: HOT_ICED,
    prices: [5.75, 6.25, 6.5],
    lines: [
      { recipe: "Pumpkin spice sauce", unit: "ml", qty: [30, 45, 45] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [240, 320, 200], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: [
      "Add the pumpkin sauce to the cup.",
      "Pull a double shot into the cup and stir.",
      "Hot: steam milk and pour. Iced: add ice and cold milk.",
      "Dust with a pinch of pumpkin spice.",
    ],
  },
  {
    name: "Maple oat latte",
    type: "drink",
    category: "Seasonal",
    season: "fall",
    blurb: "Oat milk and real maple syrup.",
    sizes: HOT_ICED,
    prices: [5.5, 6.0, 6.25],
    lines: [
      { item: "Maple syrup", unit: "ml", qty: [15, 22.5, 22.5] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Oat milk", unit: "ml", qty: [255, 340, 220] },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: ["Add the maple syrup to the cup.", "Pull a double shot into the cup and swirl.", "Hot: steam the oat milk and pour. Iced: add ice and cold oat milk."],
  },
  {
    name: "Peppermint syrup",
    type: "batch",
    category: "Syrups",
    season: "winter",
    blurb: "Simple syrup with peppermint.",
    yieldQty: 0.8,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Keeps 4 weeks refrigerated.",
    lines: [
      { item: "Granulated sugar", unit: "g", qty: 500 },
      { item: "Filtered water", unit: "ml", qty: 500 },
      { item: "Peppermint extract", unit: "ml", qty: 10 },
    ],
    steps: ["Dissolve the sugar in the water over medium heat.", "Off the heat, stir in the peppermint.", "Cool and bottle."],
  },
  {
    name: "Peppermint mocha",
    type: "drink",
    category: "Seasonal",
    season: "winter",
    blurb: "Chocolate, peppermint and espresso.",
    sizes: HOT_ICED,
    prices: [5.95, 6.45, 6.75],
    lines: [
      { recipe: "Chocolate sauce", unit: "ml", qty: [30, 45, 45] },
      { recipe: "Peppermint syrup", unit: "ml", qty: [10, 15, 15] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [230, 310, 190], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: ["Add chocolate sauce and peppermint syrup to the cup.", "Pull a double shot into the cup and stir.", "Hot: steam milk and pour. Iced: add ice and cold milk."],
  },
  {
    name: "Gingerbread syrup",
    type: "batch",
    category: "Syrups",
    season: "winter",
    blurb: "Brown sugar, ginger and cinnamon.",
    yieldQty: 0.8,
    yieldUnit: "L",
    prepMinutes: 20,
    notes: "Keeps 3 weeks refrigerated.",
    lines: [
      { item: "Brown sugar", unit: "g", qty: 400 },
      { item: "Filtered water", unit: "ml", qty: 500 },
      { item: "Ground ginger", unit: "g", qty: 6 },
      { item: "Ground cinnamon", unit: "g", qty: 4 },
    ],
    steps: ["Simmer everything for 10 minutes, stirring.", "Strain through a fine sieve.", "Cool and bottle."],
  },
  {
    name: "Gingerbread latte",
    type: "drink",
    category: "Seasonal",
    season: "winter",
    blurb: "Spiced gingerbread syrup with steamed milk.",
    sizes: HOT_ICED,
    prices: [5.75, 6.25, 6.5],
    lines: [
      { recipe: "Gingerbread syrup", unit: "ml", qty: [20, 30, 30] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [250, 330, 210], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: ["Add the gingerbread syrup to the cup.", "Pull a double shot into the cup and stir.", "Hot: steam milk and pour. Iced: add ice and cold milk."],
  },
  {
    name: "Lavender syrup",
    type: "batch",
    category: "Syrups",
    season: "spring",
    blurb: "Floral syrup steeped with culinary lavender.",
    yieldQty: 0.8,
    yieldUnit: "L",
    prepMinutes: 25,
    notes: "Use culinary lavender only. Keeps 2 weeks refrigerated.",
    lines: [
      { item: "Granulated sugar", unit: "g", qty: 500 },
      { item: "Filtered water", unit: "ml", qty: 500 },
      { item: "Dried culinary lavender", unit: "g", qty: 8 },
    ],
    steps: ["Dissolve the sugar in the water, then turn off the heat.", "Add the lavender and steep 15 minutes.", "Strain, cool and bottle."],
  },
  {
    name: "Lavender honey latte",
    type: "drink",
    category: "Seasonal",
    season: "spring",
    blurb: "Lavender syrup and a little honey.",
    sizes: HOT_ICED,
    prices: [5.75, 6.25, 6.5],
    lines: [
      { recipe: "Lavender syrup", unit: "ml", qty: [15, 20, 20] },
      { item: "Honey", unit: "ml", qty: [7.5, 10, 10] },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Whole milk", unit: "ml", qty: [245, 330, 210], note: "or alt milk" },
      { item: "Ice", unit: "g", qty: [null, null, 180] },
      ...hotIcedPackaging,
    ],
    steps: ["Stir the lavender syrup and honey into the shot.", "Hot: steam milk and pour. Iced: add ice and cold milk."],
  },
  {
    name: "Brown sugar syrup",
    type: "batch",
    category: "Syrups",
    season: "summer",
    blurb: "Brown sugar with a touch of cinnamon.",
    yieldQty: 0.85,
    yieldUnit: "L",
    prepMinutes: 15,
    notes: "Keeps 4 weeks refrigerated.",
    lines: [
      { item: "Brown sugar", unit: "g", qty: 500 },
      { item: "Filtered water", unit: "ml", qty: 500 },
      { item: "Ground cinnamon", unit: "g", qty: 3 },
    ],
    steps: ["Dissolve everything over medium heat.", "Cool and bottle."],
  },
  {
    name: "Iced brown sugar shaken espresso",
    type: "drink",
    category: "Seasonal",
    season: "summer",
    blurb: "Espresso shaken with brown sugar syrup, topped with oat milk.",
    sizes: ["16 oz iced", "20 oz iced"],
    prices: [5.75, 6.25],
    lines: [
      { recipe: SHOT, unit: "shot", qty: [1.5, 2] },
      { recipe: "Brown sugar syrup", unit: "ml", qty: [22.5, 30] },
      { item: "Ice", unit: "g", qty: [150, 180] },
      { item: "Oat milk", unit: "ml", qty: [120, 150] },
      ...coldPackaging,
    ],
    steps: ["Shake the shots, syrup and a scoop of ice hard for 10 seconds.", "Pour into a cup of ice.", "Top with oat milk."],
  },
  {
    name: "Espresso tonic",
    type: "drink",
    category: "Seasonal",
    season: "summer",
    blurb: "Bright and fizzy: espresso over tonic.",
    sizes: ["16 oz iced"],
    prices: [5.25],
    lines: [
      { item: "Ice", unit: "g", qty: 150 },
      { item: "Tonic water", unit: "ml", qty: 180 },
      { recipe: SHOT, unit: "shot", qty: 1 },
      { item: "Cup, 16 oz cold", unit: "each", qty: 1 },
      { item: "Lid, cold sip (16–24 oz)", unit: "each", qty: 1 },
    ],
    steps: ["Fill the cup with ice and cold tonic.", "Pour the shot slowly over the top so it layers."],
  },
  {
    name: "Cold brew lemonade",
    type: "drink",
    category: "Seasonal",
    season: "summer",
    blurb: "Half cold brew, half lemonade.",
    sizes: ["16 oz iced", "20 oz iced"],
    prices: [5.25, 5.75],
    lines: [
      { item: "Ice", unit: "g", qty: [150, 180] },
      { item: "Lemonade", unit: "ml", qty: [150, 180] },
      { recipe: "Cold brew concentrate", unit: "ml", qty: [90, 120] },
      ...coldPackaging,
    ],
    steps: ["Fill the cup with ice and lemonade.", "Float the cold brew on top."],
  },
];

export const TEMPLATE_GROUPS: { title: string; names: string[] }[] = [
  {
    title: "Espresso bar",
    names: [SHOT, "Americano", "Latte", "Vanilla latte", "Cappuccino", "Flat white", "Cortado", "Mocha", "Decaf espresso (double shot)"],
  },
  { title: "Brewed and cold", names: ["Drip coffee", "Iced cold brew"] },
  { title: "Tea and other", names: ["Chai latte", "Matcha latte", "Hot tea", "Hot chocolate"] },
  {
    title: "Syrups and batches",
    names: ["Simple syrup", "House vanilla syrup", "Chocolate sauce", "Cold brew concentrate"],
  },
  {
    title: "Seasonal specials",
    names: [
      "Pumpkin spice latte",
      "Maple oat latte",
      "Pumpkin spice sauce",
      "Peppermint mocha",
      "Gingerbread latte",
      "Peppermint syrup",
      "Gingerbread syrup",
      "Lavender honey latte",
      "Lavender syrup",
      "Iced brown sugar shaken espresso",
      "Espresso tonic",
      "Cold brew lemonade",
      "Brown sugar syrup",
    ],
  },
];

/** Seasonal drinks (not their syrups) suggested for a season. */
export function seasonalIdeas(season: WeatherSeason) {
  return RECIPE_TEMPLATES.filter((t) => t.season === season && t.type === "drink");
}

const byName = new Map(RECIPE_TEMPLATES.map((t) => [t.name, t]));
const key = (s: string) => s.trim().toLowerCase();

export type StarterPlan = {
  /** Templates to create, in an order where sub-recipes come first. */
  create: RecipeTemplate[];
  /** Picked (or needed) recipes the shop already has by that name. */
  existing: string[];
  /** Sub-recipes added because a picked drink uses them. */
  addedForYou: string[];
  /** Items to create because the shop doesn't have them yet. */
  newItems: string[];
};

/**
 * Works out what picking these templates would create: their sub-recipes
 * first, skipping recipes and items the shop already has (matched by name,
 * ignoring case).
 */
export function planStarterRecipes(
  picked: string[],
  existingRecipeNames: string[],
  existingItemNames: string[],
  /** Name in the shop's language, so recipes made in Chinese still count as existing. */
  localName: (english: string) => string = (s) => s,
): StarterPlan {
  const recipeSet = new Set(existingRecipeNames.map(key));
  const itemSet = new Set(existingItemNames.map(key));
  const haveRecipe = { has: (n: string) => recipeSet.has(n) || recipeSet.has(key(localName(n))) };
  const haveItem = { has: (n: string) => itemSet.has(n) || itemSet.has(key(localName(n))) };
  const pickedSet = new Set(picked);
  const order: RecipeTemplate[] = [];
  const visited = new Set<string>();
  const existing: string[] = [];
  const addedForYou: string[] = [];

  const visit = (name: string) => {
    if (visited.has(name)) return;
    visited.add(name);
    const t = byName.get(name);
    if (!t) return;
    if (haveRecipe.has(key(name)) || recipeSet.has(key(localName(name)))) {
      existing.push(name);
      return;
    }
    for (const line of t.lines) if (line.recipe) visit(line.recipe);
    order.push(t);
    if (!pickedSet.has(name)) addedForYou.push(name);
  };
  for (const name of picked) visit(name);

  const newItems = [
    ...new Set(order.flatMap((t) => t.lines.map((l) => l.item).filter((x): x is string => !!x))),
  ].filter((n) => !haveItem.has(key(n)) && !itemSet.has(key(localName(n))));

  return { create: order, existing, addedForYou, newItems };
}
