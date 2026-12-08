/**
 * Seeds a fresh database with one location, common items and starter
 * recipes a new shop can edit. Run with `npm run db:seed` (wipes existing data).
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  readReceipts,
  trainingAssignments,
  trainingPaths,
  trainingProgress,
  trainingSteps,
  complianceItems,
  equipment,
  maintenanceLogs,
  maintenanceTasks,
  posMappings,
  salesImports,
  salesLines,
  sessions,
  users,
  inventoryCountLines,
  inventoryCounts,
  itemStock,
  purchaseOrderLines,
  purchaseOrders,
  storageAreas,
  wasteEntries,
  checklistItems,
  checklistResults,
  checklistRuns,
  checklists,
  componentAmounts,
  customUnits,
  items,
  locations,
  recipeComponents,
  recipes,
  recipeSteps,
  recipeVariants,
  recipeVersions,
  sops,
  sopSteps,
  sopVersions,
  vendorItemPrices,
  vendorItems,
  vendors,
  type ChecklistItemKind,
  type ItemCategory,
  type Weekday,
  type RecipeType,
} from "@/db/schema";
import { loadEdges } from "@/lib/recipes/edges";
import { writeRecipe } from "@/lib/recipes/mutations";
import type { RecipeInput } from "@/core/recipes/validation";
import { convert, customUnitMap } from "@/core/units";
import { addDays, isOutOfRange, shopNow } from "@/core/playbook/time";
import { itemUnitCost } from "@/core/costing";
import { describePack } from "@/core/money";
import { computeAllRecipeCosts } from "@/lib/recipes/cost-data";
import { hashSecret } from "@/lib/auth/secrets";
import { loadCostContext } from "@/lib/recipes/cost-data";
import { posKey } from "@/core/sales/csv";
import { addSaleUsage } from "@/core/usage";
import { weekdayOf } from "@/core/playbook/time";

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

// ── Playbook starter content ─────────────────────────────────────────────

type SeedSop = { title: string; category: string; summary: string; steps: [string, string?][] };

const SOPS: SeedSop[] = [
  {
    title: "Dialing in espresso",
    category: "Equipment",
    summary: "Every morning, and whenever shots taste off. Adjust grind, not dose.",
    steps: [
      ["Purge the grinder with 2–3 g and discard it."],
      ["Dose 18 g, distribute and tamp level."],
      ["Pull a shot and weigh it: target 36 g out in 27–30 seconds."],
      ["Too fast or sour: grind finer. Too slow or bitter: grind coarser.", "Change one notch at a time and purge between changes."],
      ["Taste the shot that hits the target. Record the shot time on the opening checklist."],
    ],
  },
  {
    title: "Backflushing the espresso machine",
    category: "Cleaning",
    summary: "Nightly with detergent; removes coffee oils from the group heads.",
    steps: [
      ["Insert the blind basket into a portafilter."],
      ["Add one scoop (about 3 g) of espresso machine detergent.", "Never use dish soap."],
      ["Lock in and run the group for 10 seconds, then stop. Repeat 5 times."],
      ["Remove, rinse the portafilter, lock in again and repeat 5 times with water only."],
      ["Wipe the group gasket with a group brush."],
    ],
  },
  {
    title: "Steam wand deep clean",
    category: "Cleaning",
    summary: "At close. Prevents milk buildup and blocked tips.",
    steps: [
      ["Purge the wand for 2 seconds."],
      ["Wrap a damp cloth around the tip and purge again."],
      ["Soak the tip in a pitcher of hot water with milk-system cleaner for 10 minutes.", "Keep the knob closed while soaking so the solution doesn't get pulled into the boiler."],
      ["Wipe down, purge, and check the holes are clear with the tip tool."],
    ],
  },
  {
    title: "Making a sanitizer bucket",
    category: "Food safety",
    summary: "Quaternary sanitizer for wiping surfaces. Change every 4 hours or when dirty.",
    steps: [
      ["Fill the red bucket with room-temperature water to the line."],
      ["Add one sanitizer tablet and let it dissolve."],
      ["Test with a quat strip: 200–400 ppm.", "Below 200: add more sanitizer. Above 400: add water."],
      ["Label with the time made. Keep cloths submerged between uses."],
    ],
  },
  {
    title: "Opening the shop",
    category: "Opening",
    summary: "From unlocking the door to the first customer.",
    steps: [
      ["Disarm the alarm and turn on lights."],
      ["Turn on the espresso machine and grinders; they need 20 minutes to heat."],
      ["Start the opening checklist on the bar tablet."],
      ["Stock the pastry case and set out milk."],
      ["Count the till and flip the sign at opening time."],
    ],
  },
  {
    title: "Receiving a delivery",
    category: "Stock",
    summary: "Check every delivery before the driver leaves.",
    steps: [
      ["Count cases against the invoice or order."],
      ["Check dairy temperatures: 41°F or below.", "Refuse anything warmer and note it on the invoice."],
      ["Check dates; put new stock behind old (first in, first out)."],
      ["Sign the invoice and leave it in the office tray."],
    ],
  },
];

type SeedChecklistItem = {
  label: string;
  kind?: ChecklistItemKind;
  unit?: string;
  min?: number;
  max?: number;
  required?: boolean;
  sop?: string;
};

type SeedChecklist = {
  name: string;
  description: string;
  days?: ("mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun")[];
  windowStart?: string;
  windowEnd?: string;
  items: SeedChecklistItem[];
};

const FRIDGE = { kind: "temperature" as const, unit: "°F", min: 33, max: 41 };

const CHECKLISTS: SeedChecklist[] = [
  {
    name: "Opening",
    description: "Before the doors open.",
    windowStart: "06:00",
    windowEnd: "07:00",
    items: [
      { label: "Espresso machine and grinders on", sop: "Opening the shop" },
      { label: "Dial in espresso: shot time", kind: "number", unit: "s", min: 27, max: 30, sop: "Dialing in espresso" },
      { label: "Walk-in fridge temperature", ...FRIDGE },
      { label: "Under-counter milk fridge temperature", ...FRIDGE },
      { label: "Sanitizer bucket strength", kind: "number", unit: "ppm", min: 200, max: 400, sop: "Making a sanitizer bucket" },
      { label: "Pastry case stocked and labeled" },
      { label: "Till counted" },
      { label: "Doors unlocked and sign flipped" },
    ],
  },
  {
    name: "Mid-day check",
    description: "Restock and re-check temperatures after the morning rush.",
    windowStart: "12:00",
    windowEnd: "14:00",
    items: [
      { label: "Cups, lids and sleeves restocked" },
      { label: "Under-counter milk fridge temperature", ...FRIDGE },
      { label: "Fresh sanitizer bucket", kind: "number", unit: "ppm", min: 200, max: 400, sop: "Making a sanitizer bucket" },
      { label: "Restroom checked and stocked" },
      { label: "Anything to tell the closing shift?", kind: "text", required: false },
    ],
  },
  {
    name: "Closing",
    description: "After the last customer.",
    windowStart: "18:00",
    windowEnd: "19:30",
    items: [
      { label: "Backflush espresso machine", sop: "Backflushing the espresso machine" },
      { label: "Steam wands soaked and cleaned", sop: "Steam wand deep clean" },
      { label: "Open milk labeled and dated" },
      { label: "Walk-in fridge temperature", ...FRIDGE },
      { label: "Floors swept and mopped" },
      { label: "Trash and recycling out" },
      { label: "Till counted and deposit prepared" },
      { label: "Lights off, alarm set, door locked" },
    ],
  },
  {
    name: "Weekly deep clean",
    description: "Monday after close.",
    days: ["mon"],
    items: [
      { label: "Portafilters and baskets soaked" },
      { label: "Grinder burrs brushed out" },
      { label: "Fridge gaskets wiped" },
      { label: "Ice machine bin sanitized" },
    ],
  },
];

// ── Inventory starter setup ──────────────────────────────────────────────

const AREAS = ["Walk-in", "Freezer", "Dry storage", "Paper goods"];

type SeedStock = {
  item: string;
  area?: string;
  unit?: string;
  /** Base units per count unit; omit to count in the item's own unit. */
  factor?: number;
  par?: number;
  /** Quantity on the count three days ago, in count units. */
  counted?: number;
  tracked?: boolean;
};

const GAL = 3785.411784;
const QUART_CARTON = 946.352946;
const LB = 453.59237;

const STOCK: SeedStock[] = [
  { item: "Whole milk", area: "Walk-in", unit: "gallon", factor: GAL, par: 30, counted: 20 },
  { item: "Oat milk", area: "Walk-in", unit: "carton", factor: QUART_CARTON, par: 18, counted: 8 },
  { item: "Almond milk", area: "Walk-in", unit: "carton", factor: QUART_CARTON, par: 6, counted: 7 },
  { item: "Chai concentrate", area: "Walk-in", unit: "carton", factor: QUART_CARTON, par: 6, counted: 2 },
  { item: "Eggs", area: "Walk-in", par: 24, counted: 20 },
  { item: "Lemon", area: "Walk-in", par: 10, counted: 6 },
  { item: "Croissant dough (frozen)", area: "Freezer", par: 60, counted: 70 },
  { item: "Espresso beans (house blend)", area: "Dry storage", unit: "bag", factor: 5 * LB, par: 6, counted: 5 },
  { item: "Cold brew coffee (coarse ground)", area: "Dry storage", unit: "bag", factor: 5 * LB, par: 2, counted: 1.5 },
  { item: "Granulated sugar", area: "Dry storage", unit: "bag", factor: 25 * LB, par: 1, counted: 0.6 },
  { item: "Pure vanilla extract", area: "Dry storage", unit: "bottle", factor: QUART_CARTON, par: 1, counted: 0.5 },
  { item: "Sourdough bread", area: "Dry storage", unit: "loaf", factor: 20, par: 4, counted: 3 },
  { item: "Avocado", area: "Dry storage", par: 12, counted: 14 },
  { item: "Extra virgin olive oil", area: "Dry storage", unit: "tin", factor: 3000, par: 1, counted: 1 },
  { item: "Flaky sea salt", area: "Dry storage", counted: 250 },
  { item: "Chili flakes", area: "Dry storage", counted: 120 },
  { item: "Cup, 8 oz hot", area: "Paper goods", unit: "sleeve", factor: 50, par: 10, counted: 12 },
  { item: "Cup, 12 oz hot", area: "Paper goods", unit: "sleeve", factor: 50, par: 20, counted: 14 },
  { item: "Cup, 16 oz hot", area: "Paper goods", unit: "sleeve", factor: 50, par: 20, counted: 22 },
  { item: "Lid, hot (8–20 oz)", area: "Paper goods", unit: "sleeve", factor: 100, par: 15, counted: 11 },
  { item: "Cup, 16 oz cold", area: "Paper goods", unit: "sleeve", factor: 50, par: 20, counted: 18 },
  { item: "Cup, 20 oz cold", area: "Paper goods", unit: "sleeve", factor: 50, par: 10, counted: 11 },
  { item: "Lid, cold sip (16–24 oz)", area: "Paper goods", unit: "sleeve", factor: 100, par: 10, counted: 13 },
  { item: "Pastry bag", area: "Paper goods", unit: "pack", factor: 100, par: 10, counted: 12 },
  { item: "Demitasse (for here)", tracked: false },
];

// Demo accounts, one per role. Sign-in details are listed in the README.
// Replace them (Settings → Team) before anyone else uses the app.
const DEMO_PASSWORD = "demo-password-123";
const TEAM = [
  { name: "Casey", role: "owner" as const, pin: "1234", email: "owner@example.com" },
  { name: "Maya", role: "manager" as const, pin: "2222", email: "manager@example.com" },
  { name: "Leo", role: "lead" as const, pin: "3333" },
  { name: "Ana", role: "staff" as const, pin: "4444" },
  { name: "Pat", role: "bookkeeper" as const, pin: "5555", email: "books@example.com" },
];

// ── Sample POS sales ─────────────────────────────────────────────────────
// A typical day's units per POS item; the seed varies them by weekday.
// recipe/size say what each POS button makes. Hot chocolate is left unmatched
// and the gift card is "not a recipe", to show both states.
type SeedPos = {
  item: string;
  variant: string;
  perDay: number;
  price: number;
  recipe?: string;
  size?: string;
  ignored?: boolean;
};

const POS_MENU: SeedPos[] = [
  { item: "Espresso", variant: "", perDay: 8, price: 3.25, recipe: "Espresso (double shot)", size: "Standard" },
  { item: "Latte", variant: "12 oz", perDay: 20, price: 4.75, recipe: "Latte", size: "12 oz hot" },
  { item: "Latte", variant: "16 oz", perDay: 17, price: 5.25, recipe: "Latte", size: "16 oz hot" },
  { item: "Latte", variant: "Iced 16 oz", perDay: 15, price: 5.5, recipe: "Latte", size: "16 oz iced" },
  { item: "Vanilla Latte", variant: "12 oz", perDay: 10, price: 5.25, recipe: "Vanilla latte", size: "12 oz hot" },
  { item: "Vanilla Latte", variant: "16 oz", perDay: 8, price: 5.75, recipe: "Vanilla latte", size: "16 oz hot" },
  { item: "Vanilla Latte", variant: "Iced 16 oz", perDay: 9, price: 6, recipe: "Vanilla latte", size: "16 oz iced" },
  { item: "Cappuccino", variant: "8 oz", perDay: 6, price: 4.25, recipe: "Cappuccino", size: "8 oz hot" },
  { item: "Cappuccino", variant: "12 oz", perDay: 9, price: 4.75, recipe: "Cappuccino", size: "12 oz hot" },
  { item: "Cold Brew", variant: "16 oz", perDay: 12, price: 4.75, recipe: "Iced cold brew", size: "16 oz iced" },
  { item: "Cold Brew", variant: "20 oz", perDay: 7, price: 5.25, recipe: "Iced cold brew", size: "20 oz iced" },
  { item: "Chai Latte", variant: "12 oz", perDay: 6, price: 4.95, recipe: "Chai latte", size: "12 oz hot" },
  { item: "Chai Latte", variant: "16 oz", perDay: 5, price: 5.45, recipe: "Chai latte", size: "16 oz hot" },
  { item: "Chai Latte", variant: "Iced 16 oz", perDay: 4, price: 5.75, recipe: "Chai latte", size: "16 oz iced" },
  { item: "Butter Croissant", variant: "", perDay: 14, price: 4.25, recipe: "Butter croissant", size: "Standard" },
  { item: "Avocado Toast", variant: "", perDay: 7, price: 9.5, recipe: "Avocado toast", size: "Standard" },
  { item: "Hot Chocolate", variant: "12 oz", perDay: 5, price: 4.5 },
  { item: "Gift Card", variant: "", perDay: 0.3, price: 25, ignored: true },
];

/** Extra stock that "went missing" between the two seeded counts, in count units. */
const SHRINK: Record<string, number> = {
  "Whole milk": 3,
  "Espresso beans (house blend)": 0.4,
  "Croissant dough (frozen)": 4,
  "Cup, 16 oz hot": 1,
};

/** A small deterministic random generator, so the seed is the same every run. */
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

// ── Equipment and compliance ─────────────────────────────────────────────
// Dates are days relative to today, so the demo always has something due.
type SeedEquipment = {
  name: string;
  kind: "espresso" | "grinder" | "brewer" | "refrigeration" | "ice" | "water" | "oven";
  make: string;
  model: string;
  purchasedDaysAgo: number;
  warrantyDaysLeft?: number;
  service?: [name: string, phone: string];
  tasks: [title: string, everyDays: number, lastDoneDaysAgo: number | null, sop?: string][];
};

const EQUIPMENT: SeedEquipment[] = [
  {
    name: "Espresso machine",
    kind: "espresso",
    make: "Example",
    model: "2-group",
    purchasedDaysAgo: 700,
    warrantyDaysLeft: 30,
    service: ["Example Espresso Service", "(555) 010-0133"],
    tasks: [
      ["Replace group gaskets and screens", 90, 96, "Backflushing the espresso machine"],
      ["Descale and check boiler pressure", 180, 40],
      ["Soak portafilters and baskets", 7, 5],
    ],
  },
  {
    name: "Grinder 1 (house)",
    kind: "grinder",
    make: "Example",
    model: "Flat burr 75mm",
    purchasedDaysAgo: 700,
    service: ["Example Espresso Service", "(555) 010-0133"],
    tasks: [
      ["Brush out burrs and chute", 7, 8],
      ["Replace burrs", 365, 300],
    ],
  },
  {
    name: "Grinder 2 (decaf)",
    kind: "grinder",
    make: "Example",
    model: "Flat burr 64mm",
    purchasedDaysAgo: 400,
    tasks: [["Brush out burrs and chute", 7, 2]],
  },
  {
    name: "Walk-in cooler",
    kind: "refrigeration",
    make: "Example",
    model: "6×8 walk-in",
    purchasedDaysAgo: 1500,
    service: ["Example Refrigeration", "(555) 010-0177"],
    tasks: [
      ["Clean condenser coils", 90, 60],
      ["Check door gasket and sweep", 30, 33],
    ],
  },
  {
    name: "Under-counter milk fridge",
    kind: "refrigeration",
    make: "Example",
    model: "2-door under-counter",
    purchasedDaysAgo: 600,
    tasks: [["Clean condenser coils", 90, 20]],
  },
  {
    name: "Ice machine",
    kind: "ice",
    make: "Example",
    model: "250 lb/day",
    purchasedDaysAgo: 900,
    service: ["Example Refrigeration", "(555) 010-0177"],
    tasks: [["Clean and sanitize", 180, 176]],
  },
  {
    name: "Water filtration",
    kind: "water",
    make: "Example",
    model: "Twin-cartridge",
    purchasedDaysAgo: 700,
    tasks: [["Replace filter cartridges", 180, 150]],
  },
  {
    name: "Convection oven",
    kind: "oven",
    make: "Example",
    model: "Half-size",
    purchasedDaysAgo: 500,
    tasks: [["Deep clean interior and fan", 30, 12]],
  },
];

const COMPLIANCE: { name: string; kind: "license" | "permit" | "certificate" | "insurance" | "inspection"; holder?: string; expiresInDays: number; reference?: string; notes?: string }[] = [
  { name: "Health permit", kind: "permit", expiresInDays: 24, reference: "HP-20417", notes: "Renew online with the county; inspection usually follows within 2 weeks." },
  { name: "Business license", kind: "license", expiresInDays: 205, reference: "BL-88213" },
  { name: "General liability insurance", kind: "insurance", expiresInDays: 140 },
  { name: "Fire extinguisher inspection", kind: "inspection", expiresInDays: 48 },
  { name: "Food handler card", kind: "certificate", holder: "Maya", expiresInDays: 410 },
  { name: "Food handler card", kind: "certificate", holder: "Leo", expiresInDays: 12 },
  { name: "Food handler card", kind: "certificate", holder: "Ana", expiresInDays: -5 },
  { name: "Food protection manager certificate", kind: "certificate", holder: "Casey", expiresInDays: 760 },
];

/**
 * Equipment, maintenance and compliance records. Also runnable on its own
 * (`npm run db:seed -- --upkeep-only`) to add them to an existing database
 * without touching anything else.
 */
async function seedUpkeep(locationId: string, today: string, sopId: Map<string, string>) {
  await db.delete(readReceipts);
  await db.delete(trainingProgress);
  await db.delete(trainingAssignments);
  await db.delete(trainingSteps);
  await db.delete(trainingPaths);
  await db.delete(maintenanceLogs);
  await db.delete(maintenanceTasks);
  await db.delete(equipment);
  await db.delete(complianceItems);
  for (const e of EQUIPMENT) {
    const [row] = await db
      .insert(equipment)
      .values({
        locationId,
        name: e.name,
        kind: e.kind,
        make: e.make,
        model: e.model,
        purchaseDate: addDays(today, -e.purchasedDaysAgo),
        warrantyUntil: e.warrantyDaysLeft === undefined ? null : addDays(today, e.warrantyDaysLeft),
        serviceName: e.service?.[0] ?? "",
        servicePhone: e.service?.[1] ?? "",
      })
      .returning({ id: equipment.id });
    for (const [title, every, lastAgo, sop] of e.tasks) {
      const [task] = await db
        .insert(maintenanceTasks)
        .values({
          equipmentId: row.id,
          title,
          intervalDays: every,
          lastDoneDate: lastAgo === null ? null : addDays(today, -lastAgo),
          sopId: sop ? (sopId.get(sop) ?? null) : null,
        })
        .returning({ id: maintenanceTasks.id });
      if (lastAgo !== null) {
        await db.insert(maintenanceLogs).values({
          equipmentId: row.id,
          taskId: task.id,
          kind: "maintenance",
          date: addDays(today, -lastAgo),
          description: title,
          recordedBy: "Maya",
        });
      }
    }
    if (e.kind === "espresso") {
      await db.insert(maintenanceLogs).values([
        {
          equipmentId: row.id,
          kind: "repair",
          date: addDays(today, -21),
          description: "Replaced leaking steam valve on group 1",
          cost: 185,
          recordedBy: "Casey",
        },
        {
          equipmentId: row.id,
          kind: "issue",
          date: addDays(today, -1),
          description: "Group 2 drips after the shot ends and shots are running fast",
          resolved: false,
          recordedBy: "Leo",
        },
      ]);
    }
  }
  await db.insert(complianceItems).values(
    COMPLIANCE.map((c) => ({
      locationId,
      name: c.name,
      kind: c.kind,
      holder: c.holder ?? "",
      reference: c.reference ?? "",
      expiresDate: addDays(today, c.expiresInDays),
      notes: c.notes ?? "",
    })),
  );

}

// ── Training ─────────────────────────────────────────────────────────────

type SeedStep = { sop?: string; recipe?: string; task?: string; signoff?: boolean };

const TRAINING: { name: string; description: string; steps: SeedStep[] }[] = [
  {
    name: "New barista",
    description: "First two weeks on bar: opening, espresso and the core drinks.",
    steps: [
      { sop: "Opening the shop" },
      { sop: "Making a sanitizer bucket" },
      { sop: "Dialing in espresso", signoff: true },
      { recipe: "Espresso (double shot)", signoff: true },
      { recipe: "Latte", signoff: true },
      { recipe: "Cappuccino" },
      { recipe: "Iced cold brew" },
      { task: "Pull 10 shots in range while a lead watches", signoff: true },
      { sop: "Steam wand deep clean" },
    ],
  },
  {
    name: "Shift lead",
    description: "Running a shift: checklists, deliveries and the till.",
    steps: [
      { task: "Run the opening checklist start to finish", signoff: true },
      { sop: "Receiving a delivery", signoff: true },
      { sop: "Backflushing the espresso machine" },
      { task: "Count the till and prepare the deposit", signoff: true },
      { task: "Handle a customer complaint with a manager watching", signoff: true },
    ],
  },
];

/** Assignments: how many steps each person has done (signed off where needed). */
const ASSIGN: { person: string; path: string; done: number; awaiting?: number }[] = [
  { person: "Ana", path: "New barista", done: 4, awaiting: 1 },
  { person: "Leo", path: "New barista", done: 9 },
  { person: "Leo", path: "Shift lead", done: 2 },
  { person: "Maya", path: "Shift lead", done: 5 },
];

/**
 * Training paths and progress. Also runnable on its own
 * (`npm run db:seed -- --training-only`) without touching anything else.
 */
async function seedTraining() {
  await db.delete(trainingProgress);
  await db.delete(trainingAssignments);
  await db.delete(trainingSteps);
  await db.delete(trainingPaths);
  const [sopRows, recipeRows, userRows] = await Promise.all([
    db.select({ id: sops.id, title: sops.title }).from(sops),
    db.select({ id: recipes.id, name: recipes.name }).from(recipes),
    db.select({ id: users.id, name: users.name }).from(users),
  ]);
  const sopBy = new Map(sopRows.map((r) => [r.title, r.id]));
  const recipeBy = new Map(recipeRows.map((r) => [r.name, r.id]));
  const userBy = new Map(userRows.map((r) => [r.name, r.id]));
  const pathSteps = new Map<string, { id: string; signoff: boolean }[]>();
  const pathIds = new Map<string, string>();

  for (const p of TRAINING) {
    const [row] = await db
      .insert(trainingPaths)
      .values({ name: p.name, description: p.description })
      .returning({ id: trainingPaths.id });
    pathIds.set(p.name, row.id);
    const steps = p.steps
      .map((s, i) => ({
        id: crypto.randomUUID(),
        pathId: row.id,
        sortOrder: i,
        kind: (s.sop ? "sop" : s.recipe ? "recipe" : "task") as "sop" | "recipe" | "task",
        refId: s.sop ? (sopBy.get(s.sop) ?? null) : s.recipe ? (recipeBy.get(s.recipe) ?? null) : null,
        title: s.task ?? "",
        requiresSignoff: s.signoff ?? false,
      }))
      .filter((s) => s.kind === "task" || s.refId);
    await db.insert(trainingSteps).values(steps);
    pathSteps.set(p.name, steps.map((s) => ({ id: s.id, signoff: s.requiresSignoff })));
  }

  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
  for (const a of ASSIGN) {
    const userId = userBy.get(a.person);
    const steps = pathSteps.get(a.path);
    if (!userId || !steps) continue;
    const complete = a.done >= steps.length;
    const [row] = await db
      .insert(trainingAssignments)
      .values({
        pathId: pathIds.get(a.path)!,
        userId,
        assignedBy: "Casey",
        assignedAt: daysAgo(20),
        completedAt: complete ? daysAgo(3) : null,
      })
      .returning({ id: trainingAssignments.id });
    const progress = steps.slice(0, a.done + (a.awaiting ?? 0)).map((s, i) => {
      const awaiting = i >= a.done;
      return {
        assignmentId: row.id,
        stepId: s.id,
        learnedAt: daysAgo(15 - i),
        signedOffAt: s.signoff && !awaiting ? daysAgo(14 - i) : null,
        signedOffBy: s.signoff && !awaiting ? "Maya" : "",
      };
    });
    if (progress.length) await db.insert(trainingProgress).values(progress);
  }
}

async function seedUpkeepOnly() {
  const [loc] = await db.select().from(locations).limit(1);
  if (!loc) throw new Error("No shop yet. Run the full seed or set up the shop first.");
  const sopRows = await db.select({ id: sops.id, title: sops.title }).from(sops);
  await seedUpkeep(loc.id, shopNow(loc.timezone).date, new Map(sopRows.map((r) => [r.title, r.id])));
  console.log(`Seeded ${EQUIPMENT.length} pieces of equipment and ${COMPLIANCE.length} compliance records.`);
}

async function main() {
  if (process.argv.includes("--upkeep-only")) return seedUpkeepOnly();
  if (process.argv.includes("--training-only")) {
    await seedTraining();
    console.log(`Seeded ${TRAINING.length} training paths and ${ASSIGN.length} assignments.`);
    return;
  }

  console.log("Clearing existing data…");
  await db.delete(maintenanceLogs);
  await db.delete(maintenanceTasks);
  await db.delete(equipment);
  await db.delete(complianceItems);
  await db.delete(posMappings);
  await db.delete(salesLines);
  await db.delete(salesImports);
  await db.delete(sessions);
  await db.delete(users);
  await db.delete(purchaseOrderLines);
  await db.delete(purchaseOrders);
  await db.delete(wasteEntries);
  await db.delete(inventoryCountLines);
  await db.delete(inventoryCounts);
  await db.delete(itemStock);
  await db.delete(storageAreas);
  await db.delete(checklistResults);
  await db.delete(checklistRuns);
  await db.delete(checklistItems);
  await db.delete(checklists);
  await db.delete(sopVersions);
  await db.delete(sopSteps);
  await db.delete(sops);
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

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  for (const t of TEAM) {
    await db.insert(users).values({
      name: t.name,
      role: t.role,
      email: t.email ?? null,
      pinHash: await hashSecret(t.pin),
      pinLength: t.pin.length,
      passwordHash: t.email ? await hashSecret(DEMO_PASSWORD) : null,
    });
  }

  const [loc] = await db
    .insert(locations)
    .values({ name: "Main shop", timezone })
    .returning({ id: locations.id });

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

  // Procedures
  const sopId = new Map<string, string>();
  for (const sop of SOPS) {
    const id = crypto.randomUUID();
    sopId.set(sop.title, id);
    const steps = sop.steps.map(([text, note = ""], i) => ({
      id: crypto.randomUUID(),
      sopId: id,
      text,
      note,
      sortOrder: i,
    }));
    await db.insert(sops).values({ id, title: sop.title, category: sop.category, summary: sop.summary });
    await db.insert(sopSteps).values(steps);
    await db.insert(sopVersions).values({
      sopId: id,
      version: 1,
      changeNote: "Starter procedure",
      changedBy: "Setup",
      snapshot: { ...sop, id },
    });
  }

  // Checklists
  const created: { id: string; def: SeedChecklist; items: (SeedChecklistItem & { id: string })[] }[] = [];
  for (const [order, c] of CHECKLISTS.entries()) {
    const id = crypto.randomUUID();
    await db.insert(checklists).values({
      id,
      name: c.name,
      description: c.description,
      days: c.days ?? ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
      windowStart: c.windowStart ?? null,
      windowEnd: c.windowEnd ?? null,
      sortOrder: order,
    });
    const items = c.items.map((i) => ({ ...i, id: crypto.randomUUID() }));
    await db.insert(checklistItems).values(
      items.map((i, idx) => ({
        id: i.id,
        checklistId: id,
        sortOrder: idx,
        label: i.label,
        kind: i.kind ?? "check",
        unit: i.unit ?? "",
        min: i.min ?? null,
        max: i.max ?? null,
        required: i.required ?? true,
        sopId: i.sop ? (sopId.get(i.sop) ?? null) : null,
      })),
    );
    created.push({ id, def: c, items });
  }

  // Three days of completed opening and closing runs, so logs have history.
  const today = shopNow(timezone).date;
  const staff = ["Maya", "Leo", "Ana"];
  for (const daysAgo of [3, 2, 1]) {
    const date = addDays(today, -daysAgo);
    for (const c of created.filter((x) => x.def.name === "Opening" || x.def.name === "Closing")) {
      const by = staff[(daysAgo + (c.def.name === "Closing" ? 1 : 0)) % staff.length];
      const [h, m] = (c.def.windowStart ?? "08:00").split(":").map(Number);
      const base = new Date(`${date}T00:00:00`);
      base.setHours(h, m + 10);
      const runId = crypto.randomUUID();
      await db.insert(checklistRuns).values({
        id: runId,
        checklistId: c.id,
        date,
        startedAt: base,
        completedAt: new Date(base.getTime() + 35 * 60_000),
        completedBy: by,
      });
      await db.insert(checklistResults).values(
        c.items.map((i, idx) => {
          const kind = i.kind ?? "check";
          let value: number | null = null;
          let note = "";
          if (kind === "temperature") {
            value = 36 + ((idx + daysAgo) % 4);
            // One warm walk-in reading two days ago, with what was done about it.
            if (daysAgo === 2 && c.def.name === "Opening" && i.label.startsWith("Walk-in")) {
              value = 44;
              note = "Door left ajar after delivery. Closed it, moved milk to the reach-in, re-checked at 7:30: 39°F.";
            }
          } else if (kind === "number") {
            value = i.unit === "s" ? 28 + (daysAgo % 2) : 300;
          }
          return {
            runId,
            itemId: i.id,
            label: i.label,
            kind,
            unit: i.unit ?? "",
            min: i.min ?? null,
            max: i.max ?? null,
            done: true,
            value,
            text: "",
            note,
            outOfRange: isOutOfRange(value, i.min ?? null, i.max ?? null),
            recordedBy: by,
            recordedAt: new Date(base.getTime() + idx * 3 * 60_000),
          };
        }),
      );
    }
  }

  // ── Inventory: areas, pars, a count three days ago, a delivery, waste ──
  const areaRows = await db
    .insert(storageAreas)
    .values(AREAS.map((name, i) => ({ locationId: loc.id, name, sortOrder: i })))
    .returning({ id: storageAreas.id, name: storageAreas.name });
  const areaId = new Map(areaRows.map((a) => [a.name, a.id]));

  await db.insert(itemStock).values(
    STOCK.map((st, i) => ({
      itemId: itemId.get(st.item)!,
      locationId: loc.id,
      tracked: st.tracked ?? true,
      storageAreaId: st.area ? (areaId.get(st.area) ?? null) : null,
      shelfOrder: i,
      countUnit: st.unit ?? itemUnit.get(st.item)!,
      countFactor: st.factor ?? 1,
      parLevel: st.par ?? null,
    })),
  );

  const at = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00`);
  const countDate = addDays(today, -3);
  const [count] = await db
    .insert(inventoryCounts)
    .values({
      locationId: loc.id,
      date: countDate,
      startedAt: at(countDate, "14:30"),
      completedAt: at(countDate, "15:10"),
      completedBy: "Maya",
    })
    .returning({ id: inventoryCounts.id });
  await db.insert(inventoryCountLines).values(
    STOCK.filter((st) => st.counted !== undefined).map((st) => ({
      countId: count.id,
      itemId: itemId.get(st.item)!,
      quantity: st.counted!,
      countUnit: st.unit ?? itemUnit.get(st.item)!,
      countFactor: st.factor ?? 1,
      baseQty: st.counted! * (st.factor ?? 1),
      countedBy: "Maya",
      countedAt: at(countDate, "14:45"),
    })),
  );

  // Pack details for orders, looked up from what was inserted above.
  const packRows = await db.select().from(vendorItems);
  const packFor = (item: string, vendor: string) => {
    const p = packRows.find((r) => r.itemId === itemId.get(item) && r.vendorId === vendorId.get(vendor));
    if (!p) throw new Error(`No pack for ${item} from ${vendor}`);
    return p;
  };
  const line = (item: string, vendor: string, ordered: number, received: number | null, note = "") => {
    const p = packFor(item, vendor);
    return {
      itemId: p.itemId,
      vendorItemId: p.id,
      itemName: item,
      sku: p.sku,
      packDescription: describePack(p),
      packBaseQty: p.baseQty,
      packPrice: p.packPrice,
      packsOrdered: ordered,
      packsReceived: received,
      receivedNote: note,
    };
  };

  // Dairy delivered two days ago, one line short.
  const dairyDate = addDays(today, -3);
  const [dairy] = await db
    .insert(purchaseOrders)
    .values({
      locationId: loc.id,
      vendorId: vendorId.get("Valley Dairy Supply")!,
      status: "received",
      orderDate: dairyDate,
      expectedDate: addDays(today, -2),
      sentAt: at(dairyDate, "15:30"),
      sentBy: "Maya",
      receivedAt: at(addDays(today, -2), "06:40"),
      receivedBy: "Leo",
    })
    .returning({ id: purchaseOrders.id });
  await db.insert(purchaseOrderLines).values(
    [
      line("Whole milk", "Valley Dairy Supply", 2, 2),
      line("Almond milk", "Valley Dairy Supply", 1, 0, "Out of stock; driver says back Thursday"),
    ].map((l, i) => ({ ...l, poId: dairy.id, sortOrder: i })),
  );

  // Bakery order sent yesterday, not yet delivered.
  const bakeDate = addDays(today, -1);
  const [bake] = await db
    .insert(purchaseOrders)
    .values({
      locationId: loc.id,
      vendorId: vendorId.get("Bakehouse Wholesale")!,
      status: "sent",
      orderDate: bakeDate,
      expectedDate: today,
      sentAt: at(bakeDate, "13:15"),
      sentBy: "Ana",
    })
    .returning({ id: purchaseOrders.id });
  await db.insert(purchaseOrderLines).values(
    [line("Croissant dough (frozen)", "Bakehouse Wholesale", 1, null), line("Sourdough bread", "Bakehouse Wholesale", 1, null)].map(
      (l, i) => ({ ...l, poId: bake.id, sortOrder: i }),
    ),
  );

  // Waste over the last few days, priced like the app prices it.
  const unitCostOf = (item: string) =>
    itemUnitCost(packRows.filter((r) => r.itemId === itemId.get(item)));
  const costs = await computeAllRecipeCosts();
  const recipeServingCost = (name: string) => {
    const c = costs[recipeId.get(name)!]?.variants[0];
    return c && c.complete ? c.costPerServing : null;
  };
  const waste = [
    { daysAgo: 1, item: "Whole milk", quantity: 1, unit: "gallon", baseQty: GAL, reason: "expired" as const, note: "Past date at open", by: "Leo" },
    { daysAgo: 2, item: "Oat milk", quantity: 1, unit: "carton", baseQty: QUART_CARTON, reason: "spoiled" as const, note: "Opened carton left out overnight", by: "Ana" },
    { daysAgo: 1, recipe: "Butter croissant", quantity: 3, unit: "serving", reason: "expired" as const, note: "Unsold at close", by: "Maya" },
    { daysAgo: 0, recipe: "Latte", quantity: 2, unit: "serving", reason: "remade" as const, note: "Wrong milk", by: "Leo" },
  ];
  await db.insert(wasteEntries).values(
    waste.map((w) => {
      const date = addDays(today, -w.daysAgo);
      if ("item" in w && w.item) {
        const uc = unitCostOf(w.item);
        return {
          locationId: loc.id,
          date,
          itemId: itemId.get(w.item)!,
          recipeId: null,
          name: w.item,
          quantity: w.quantity,
          unit: w.unit,
          baseQty: w.baseQty,
          reason: w.reason,
          value: uc === null ? null : uc * w.baseQty!,
          note: w.note,
          recordedBy: w.by,
          createdAt: at(date, "08:00"),
        };
      }
      const per = recipeServingCost(w.recipe!);
      return {
        locationId: loc.id,
        date,
        itemId: null,
        recipeId: recipeId.get(w.recipe!)!,
        name: w.recipe!,
        quantity: w.quantity,
        unit: w.unit,
        baseQty: null,
        reason: w.reason,
        value: per === null ? null : per * w.quantity,
        note: w.note,
        recordedBy: w.by,
        createdAt: at(date, w.daysAgo === 0 ? "07:30" : "19:00"),
      };
    }),
  );

  // ── Sales: two weeks of POS sales, matched to recipes ──
  const variantRows = await db.select().from(recipeVariants);
  const variantId = (recipe: string, size: string) =>
    variantRows.find((v) => v.recipeId === recipeId.get(recipe) && v.name === size)?.id ?? null;
  const rand = rng(42);
  const saleDays = Array.from({ length: 13 }, (_, i) => addDays(today, -13 + i));
  const sales = saleDays.flatMap((date) => {
    const busy = ["sat", "sun"].includes(weekdayOf(date)) ? 1.25 : weekdayOf(date) === "mon" ? 0.85 : 1;
    return POS_MENU.map((m) => {
      const quantity = Math.max(0, Math.round(m.perDay * busy * (0.8 + rand() * 0.4)));
      return { date, m, quantity, netSales: Math.round(quantity * m.price * 100) / 100 };
    }).filter((x) => x.quantity > 0);
  });
  const [imp] = await db
    .insert(salesImports)
    .values({
      locationId: loc.id,
      filename: "item-sales-sample.csv",
      startDate: saleDays[0],
      endDate: saleDays.at(-1)!,
      rowCount: sales.length,
      netSales: sales.reduce((s, x) => s + x.netSales, 0),
      importedBy: "Maya",
    })
    .returning({ id: salesImports.id });
  await db.insert(salesLines).values(
    sales.map((x) => ({
      importId: imp.id,
      locationId: loc.id,
      date: x.date,
      posItem: x.m.item,
      posVariant: x.m.variant,
      quantity: x.quantity,
      netSales: x.netSales,
    })),
  );
  await db.insert(posMappings).values(
    POS_MENU.map((m) => ({
      posKey: posKey(m.item, m.variant),
      posItem: m.item,
      posVariant: m.variant,
      recipeId: m.recipe ? (recipeId.get(m.recipe) ?? null) : null,
      variantId: m.recipe && m.size ? variantId(m.recipe, m.size) : null,
      ignored: m.ignored ?? false,
    })),
  );

  // Deliveries between the two counts.
  const roastDate = addDays(today, -8);
  const [roast] = await db
    .insert(purchaseOrders)
    .values({
      locationId: loc.id,
      vendorId: vendorId.get("Example Roasting Co.")!,
      status: "received",
      orderDate: roastDate,
      expectedDate: addDays(today, -7),
      sentAt: at(roastDate, "10:00"),
      sentBy: "Maya",
      receivedAt: at(addDays(today, -7), "09:15"),
      receivedBy: "Leo",
    })
    .returning({ id: purchaseOrders.id });
  await db.insert(purchaseOrderLines).values({ ...line("Espresso beans (house blend)", "Example Roasting Co.", 4, 4), poId: roast.id });
  const milkDate = addDays(today, -7);
  const [milk] = await db
    .insert(purchaseOrders)
    .values({
      locationId: loc.id,
      vendorId: vendorId.get("Valley Dairy Supply")!,
      status: "received",
      orderDate: milkDate,
      expectedDate: addDays(today, -6),
      sentAt: at(milkDate, "15:00"),
      sentBy: "Maya",
      receivedAt: at(addDays(today, -6), "06:30"),
      receivedBy: "Leo",
    })
    .returning({ id: purchaseOrders.id });
  await db.insert(purchaseOrderLines).values({ ...line("Whole milk", "Valley Dairy Supply", 8, 8), poId: milk.id });
  const doughDate = addDays(today, -8);
  const [dough] = await db
    .insert(purchaseOrders)
    .values({
      locationId: loc.id,
      vendorId: vendorId.get("Bakehouse Wholesale")!,
      status: "received",
      orderDate: doughDate,
      expectedDate: addDays(today, -7),
      sentAt: at(doughDate, "11:00"),
      sentBy: "Maya",
      receivedAt: at(addDays(today, -7), "07:10"),
      receivedBy: "Ana",
    })
    .returning({ id: purchaseOrders.id });
  await db.insert(purchaseOrderLines).values({ ...line("Croissant dough (frozen)", "Bakehouse Wholesale", 2, 2), poId: dough.id });

  // An earlier count, worked back from the later one: what sales used and
  // deliveries added in between, plus a little shrink on a few items.
  const ctx = await loadCostContext();
  const firstCountDate = addDays(today, -10);
  const used = new Map<string, number>();
  for (const x of sales) {
    if (x.date <= firstCountDate || x.date > countDate || !x.m.recipe) continue;
    addSaleUsage(recipeId.get(x.m.recipe)!, x.m.size ? variantId(x.m.recipe, x.m.size) : null, x.quantity, ctx, used);
  }
  const receivedBetween = new Map<string, number>([
    [itemId.get("Espresso beans (house blend)")!, 4 * 5 * LB],
    [itemId.get("Whole milk")!, 8 * 4 * GAL],
    [itemId.get("Croissant dough (frozen)")!, 2 * 60],
  ]);
  const [firstCount] = await db
    .insert(inventoryCounts)
    .values({
      locationId: loc.id,
      date: firstCountDate,
      startedAt: at(firstCountDate, "14:30"),
      completedAt: at(firstCountDate, "15:05"),
      completedBy: "Maya",
    })
    .returning({ id: inventoryCounts.id });
  await db.insert(inventoryCountLines).values(
    STOCK.filter((st) => st.counted !== undefined).map((st) => {
      const id = itemId.get(st.item)!;
      const factor = st.factor ?? 1;
      const endBase = st.counted! * factor;
      const startBase = Math.max(
        endBase * 0.2,
        endBase + (used.get(id) ?? 0) - (receivedBetween.get(id) ?? 0) + (SHRINK[st.item] ?? 0) * factor,
      );
      // Round to what someone would actually count (quarter units).
      const quantity = Math.round((startBase / factor) * 4) / 4;
      return {
        countId: firstCount.id,
        itemId: id,
        quantity,
        countUnit: st.unit ?? itemUnit.get(st.item)!,
        countFactor: factor,
        baseQty: quantity * factor,
        countedBy: "Maya",
        countedAt: at(firstCountDate, "14:50"),
      };
    }),
  );

  await seedUpkeep(loc.id, today, sopId);
  await seedTraining();

  // A change staff are asked to read: Maya has read it, the others haven't yet.
  const sanitizer = sopId.get("Making a sanitizer bucket")!;
  await db.update(sops).set({ version: 2 }).where(eq(sops.id, sanitizer));
  await db
    .update(sopSteps)
    .set({ note: "Test strips are in the drawer under the register. Below 200: add more sanitizer. Above 400: add water." })
    .where(and(eq(sopSteps.sopId, sanitizer), eq(sopSteps.sortOrder, 2)));
  await db.insert(sopVersions).values({
    sopId: sanitizer,
    version: 2,
    changeNote: "Test strips moved to the drawer under the register",
    changedBy: "Maya",
    notify: true,
    snapshot: { id: sanitizer, note: "see steps" },
  });
  const maya = (await db.select({ id: users.id }).from(users).where(eq(users.name, "Maya")))[0];
  if (maya) await db.insert(readReceipts).values({ userId: maya.id, docType: "sop", docId: sanitizer, version: 2 });

  console.log(
    `Seeded ${EQUIPMENT.length} pieces of equipment, ${COMPLIANCE.length} compliance records, ${sales.length} sales lines over ${saleDays.length} days, ${TEAM.length} demo accounts, inventory (${AREAS.length} areas, 2 counts, 5 orders, ${waste.length} waste entries), ${SOPS.length} procedures, ${CHECKLISTS.length} checklists with 3 days of history, ${ITEMS.length} items, ${VENDORS.length} vendors, ${PACKS.length} vendor prices and ${RECIPES.length} recipes.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
