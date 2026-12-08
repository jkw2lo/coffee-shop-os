/**
 * Short explanations shown behind the (i) icons. Kept in one place so the
 * wording stays consistent and easy to improve.
 */
export type HelpEntry = { title: string; body: string };

export const HELP = {
  // Today
  today: {
    title: "Today",
    body: "Your starting point each shift: what's due now, what needs ordering, what's running low, and anything that needs your attention.",
  },
  "today.checklists": {
    title: "Today's checklists",
    body: "The checklists scheduled for today. Tap Start to fill one in. Each one turns Late if it isn't signed off by its finish time.",
  },
  "today.orders": {
    title: "Orders due",
    body: "Vendors you should order from today, based on their order days and cutoff times. Starting an order fills in everything that's below par.",
  },
  "today.lowStock": {
    title: "Low stock",
    body: "Items with less on hand than their par level, worst first. On hand is estimated from your last count, plus deliveries, minus waste and what sales used.",
  },
  "today.upkeep": {
    title: "Maintenance & renewals",
    body: "Problems staff have reported, equipment maintenance due this week, and permits or certificates that expire within 30 days.",
  },
  "today.reads": {
    title: "Changes to read",
    body: "A recipe or procedure was updated and the team was asked to read it. Open each one and tap “I've read this” so your manager knows you've seen it.",
  },

  // Recipes
  recipes: {
    title: "Recipes",
    body: "Every drink, food item and batch recipe in one place, with sizes, amounts, steps and allergens. Staff use this to make things the same way every time.",
  },
  "recipes.quick": {
    title: "Quick sheet",
    body: "Every published recipe's amounts on one screen, grouped by category. Pick a size to see only that column, search by drink or ingredient, and print it for the bar.",
  },
  "item.type": {
    title: "Item types",
    body: "Ingredients go into recipes. Packaging is cups, lids and bags: recipes can use it, and the quick sheet hides it unless you ask. Retail is anything you sell as-is, like bags of beans.",
  },
  "vendor.schedule": {
    title: "Order schedule",
    body: "Pick the days you place orders and the time the vendor stops taking them. On order days, Today reminds you before the cutoff and an order can be started with everything below par filled in.",
  },
  "vendor.minimum": {
    title: "Minimum order",
    body: "If an order adds up to less than this, it shows a warning, so you don't pay a small-order fee by accident.",
  },
  "checklist.schedule": {
    title: "When it's due",
    body: "Pick the days it runs. With a start and finish time it shows on Today during that window and turns Late after the finish time. Without times it can be done any time that day.",
  },
  "checklist.items": {
    title: "Checklist items",
    body: "Most items are a simple tick. A reading (like a fridge temperature) has an OK range; anything outside it is flagged and needs a note. Link an item to a procedure and staff get a How to link right on the checklist.",
  },
  "sop.steps": {
    title: "Writing good steps",
    body: "Keep each step to one action. Add a photo where it helps, a timer for anything timed (it's suggested when a step mentions minutes or seconds), and a tip or warning for what people get wrong. Staff can then Step through it full screen.",
  },
  "equipment.service": {
    title: "Service contact",
    body: "Saved here so whoever is on shift can call for a repair. After saving, open the equipment to add maintenance tasks, like monthly descaling, and log problems.",
  },
  "setup.owner": {
    title: "The owner account",
    body: "You can see costs, change settings and add your team. Use email and password on your own phone or computer. Staff you add later only need a PIN for the shop tablet.",
  },
  "setup.pin": {
    title: "PIN sign-in",
    body: "On the shop tablet, people tap their name and enter their PIN. Once the app knows how long your PIN is, it signs you in as soon as you enter the last digit.",
  },
  "recipes.bar": {
    title: "Bar mode",
    body: "A full-screen, large-text view for a tablet on the bar. Swipe or use the arrow keys to move between recipes.",
  },
  "recipe.cost": {
    title: "Cost and margin",
    body: "What one serving costs to make, worked out from your vendor prices and the amounts in the recipe. Margin is how much of the menu price you keep. Only owners, managers and the bookkeeper see this.",
  },
  "recipe.allergens": {
    title: "Allergens",
    body: "Worked out automatically from the allergens set on each ingredient, including ingredients inside sub-recipes like syrups.",
  },
  "recipe.sizes": {
    title: "Sizes",
    body: "Each size (12 oz, 16 oz iced…) gets its own amounts and menu price. If a recipe is always made the same way, keep one size.",
  },
  "recipe.subRecipe": {
    title: "Sub-recipes",
    body: "A recipe used inside another, like house vanilla syrup inside a vanilla latte. Make batch recipes (syrups, cold brew) the Batch type to use them this way.",
  },

  // Playbook
  playbook: {
    title: "Playbook",
    body: "How the shop runs: daily checklists, food safety logs, step-by-step procedures, equipment upkeep, permits and staff training.",
  },
  "playbook.today": {
    title: "Today's checklists",
    body: "The checklists due today with live progress. Several people can work on the same checklist at once from different devices.",
  },
  "playbook.checklists": {
    title: "Checklists",
    body: "Repeating lists like Opening and Closing. Set which days they run and when they must be finished. Readings like fridge temperatures are flagged if they're out of range. Link a procedure to any item so staff can see how to do it, or step through it, during the shift.",
  },
  "playbook.procedures": {
    title: "Procedures",
    body: "Step-by-step instructions (SOPs) for how things are done here, with tips, warnings, photos and timers. Write the procedure first, then link it from a checklist item so staff can look it up, or tap Step through for a full-screen guide.",
  },
  "playbook.logs": {
    title: "Logs",
    body: "A record of every reading and signed-off checklist for the last 30 days. Print it for a health inspector.",
  },
  "playbook.equipment": {
    title: "Equipment",
    body: "Every machine, its warranty and service contact, and the maintenance it needs. Anyone can report a problem; managers mark it fixed.",
  },
  "playbook.compliance": {
    title: "Compliance",
    body: "Permits, licenses, insurance, inspections and food handler cards with their expiry dates. Anything expiring within 30 days shows on Today.",
  },
  "playbook.training": {
    title: "Training",
    body: "Training paths made of procedures, recipes and hands-on tasks. Trainees mark steps learned; managers sign off the ones they've watched them do.",
  },
  "training.matrix": {
    title: "Skills matrix",
    body: "Everyone against every training path: done, in progress, or not assigned. Open a cell to see details or sign off steps.",
  },

  // Stock
  stock: {
    title: "Stock",
    body: "What you have, what to order, what was wasted, what everything costs, and who you buy it from.",
  },
  "stock.inventory": {
    title: "Inventory",
    body: "How much of each item you have, compared with its par level (the amount you want on hand). Count regularly to keep it accurate.",
  },
  "stock.pars": {
    title: "Pars & storage areas",
    body: "Par is the amount you want on hand after a delivery. Count units are what staff count in (case, carton, sleeve). Storage areas set the order of the count sheet.",
  },
  "stock.count": {
    title: "Inventory count",
    body: "Count what's on the shelf. Each number saves as you go, so several people can count at once. Items you skip keep their last count.",
  },
  "stock.orders": {
    title: "Orders",
    body: "When to order from each vendor and what to order. New orders start with everything below par, rounded to whole packs. Receive deliveries here to add them to stock.",
  },
  "stock.waste": {
    title: "Waste",
    body: "Log anything thrown out, spilled, remade or comped. It's priced automatically so you can see what waste costs each week.",
  },
  "stock.items": {
    title: "Items",
    body: "Everything you buy: ingredients, packaging and retail goods. Add each vendor's pack and price so recipes and waste can be costed.",
  },
  "stock.vendors": {
    title: "Vendors",
    body: "Who you buy from, how to reach them, and their order days, cutoff times and minimums.",
  },
  "stock.units": {
    title: "Recipe units",
    body: "Units your recipes use that aren't standard measures, like pumps or scoops. Tell the app what one is in ml or g so it can cost them.",
  },

  // Plan
  plan: {
    title: "Plan",
    body: "Sales, food cost and where stock goes. Import sales from your POS to unlock these reports.",
  },
  "plan.overview": {
    title: "Overview",
    body: "Sales, food and packaging cost %, waste and deliveries for a period. Food cost % is what your sales should have cost to make, from recipes.",
  },
  "plan.variance": {
    title: "Variance",
    body: "Compares two counts: opening + deliveries − waste − what sales should have used, against what was actually counted. Gaps point to over-pouring, unlogged waste, miscounts or theft.",
  },
  "plan.sales": {
    title: "Sales data",
    body: "Upload an item sales export (CSV) from your POS. Each POS item is matched once to a recipe and size so sales count against stock and cost.",
  },

  // Settings
  "settings.team": {
    title: "Team",
    body: "Everyone who can sign in. Roles decide what each person sees and can change. Staff sign in on the shop tablet with a PIN.",
  },
  "settings.shop": {
    title: "Shop settings",
    body: "Your shop's name and timezone. The timezone decides when checklists, counts and order cutoffs are due.",
  },
  "settings.features": {
    title: "Features",
    body: "Choose how much of the app the shop uses. Features you switch off disappear from menus and Today, but their data is kept.",
  },
  data: {
    title: "Data & exports",
    body: "Every table the app keeps, ready to view, download as a spreadsheet, or print. Your data is yours to take anywhere.",
  },
  timeclock: {
    title: "Time clock",
    body: "Clock in when you start, take breaks, and clock out when you leave. Managers see weekly hours and can fix a missed punch, with a note saying why.",
  },
  appearance: {
    title: "Appearance",
    body: "Pick your own colours and text size, and meet the shop mascot. Owners and managers choose what the mascot looks like.",
  },
  menus: {
    title: "Menus",
    body: "Menus decide what's on offer. An all-day menu stays on; seasonal menus switch on and off by date. Each item can have a customer-facing name that's different from the recipe name staff see.",
  },
  assistant: {
    title: "AI helper",
    body: "Optional. With an Anthropic API key, Claude can search the web for trending drinks and read your records for patterns the regular alerts miss. Without a key, copy the prompt into Claude yourself. Nothing else in the app depends on it.",
  },
  setup: {
    title: "Getting started",
    body: "A short guide to setting up the app. Each step explains what to do and why, and ticks itself off when it's done.",
  },
  branding: {
    title: "Brand studio",
    body: "Your logo, colours and fonts in one place, and ready-made designs for cups, bags, napkins, cards, menus and signs that use them.",
  },
  "brand.kit": {
    title: "Brand kit",
    body: "The basics every design uses: your logo, five colours, a heading and body font, and contact details. Change them here and every design updates.",
  },
  "brand.designs": {
    title: "Designs",
    body: "Pick something to make and it starts with your kit already applied. Adjust the options, then download a PNG or SVG, or print.",
  },
  "brand.files": {
    title: "Brand files",
    body: "Keep logos, photos and artwork from your designer or printer in one place, so anyone can find the right version.",
  },
} satisfies Record<string, HelpEntry>;

export type HelpId = keyof typeof HELP;
