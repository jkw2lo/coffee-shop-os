# Shop OS

One place to run an independent coffee shop (1–5 locations, single-location first):
recipes, procedures, inventory, ordering, vendors and planning.

Product spec: https://claude.ai/artifact/A6j5pTLNY9Ss5jWSctWfqM

## What's built

- **App shell** — sidebar on tablets and laptops, bottom tabs on phones, five sections
  (Today, Recipes, Playbook, Stock, Plan). Unbuilt sections show their planned scope.
- **Recipes** — drinks, food and batch recipes with:
  - sizes (12 oz hot, 16 oz iced…) with amounts per size
  - sub-recipes (syrups, cold brew, espresso) nested to any depth, with loop protection
  - allergens rolled up from ingredients through sub-recipes
  - batch scaling (×0.5 to ×4) with g→kg and ml→L conversion
  - version history with a "what changed" note on every save
  - draft / published / archived, duplicate, print
  - an editor with inline "add new item"
- **Bar mode** (`/bar`) — full-screen, large-text recipes for a shared bar tablet;
  swipe or use the arrow keys to move between recipes.
- **Playbook → Today** — the checklists due today (in the shop's timezone) with live
  progress and late flags; also shown on the Today screen.
- **Checklists** — opening, mid-day, closing and weekly lists with days, a time window,
  and items that are tick boxes, temperatures, number readings or notes. Readings have
  limits; anything out of range is flagged and needs a corrective action before sign-off.
  Entries save as they're made (several devices can share one run) and record who did
  them; sign-off locks the run, and a manager can reopen it.
- **Procedures** — step-by-step SOPs with tips and warnings, version history, and links
  from checklist items ("How to").
- **Logs** — 30 days of temperature and other readings with corrective actions, plus
  checklist history; printable for a health inspection.
- **Stock → Inventory** — on-hand stock for every tracked item, estimated from the last
  count plus deliveries received minus waste logged; below-par and out-of-stock flags.
  Count sheets follow storage-area walk order, save as you go, and show the expected
  amount. Set pars, count units (case, carton, sleeve…) and storage areas under
  "Pars & areas".
- **Stock → Orders** — an order schedule from each vendor's order days and cutoff
  (flags a missed cutoff), draft orders pre-filled with everything below par (rounded
  to whole packs), minimum-order warnings, order text to copy or email, and receiving
  that records shorts and adds what arrived to stock.
- **Stock → Waste** — log waste by item or recipe with a reason; priced automatically,
  with weekly and 30-day totals by reason.
- **Today** — also shows orders due and the items most below par.
- **Stock → Items** — every ingredient, packaging and retail item with its unit,
  allergens, vendors and prices; flags items used in recipes that have no price.
  Items like tap water and ice can be marked "not costed".
- **Stock → Vendors** — reps, phone and email, account number, order days, cutoff time,
  delivery days, minimum order and payment terms.
- **Vendor prices** — each vendor's pack ("12 × 32 fl oz") and price, a preferred
  vendor per item, and price history on every change.
- **Recipe costing** — cost per serving for each size, rolled up through sub-recipes,
  plus menu price and margin. Shop-defined units (e.g. 1 pump = 7.5 ml) let costing
  convert recipe amounts. Costs are hidden from roles that can't see them.

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4,
Drizzle ORM on SQLite (libSQL), Zod, Vitest.

Reads are cached with `"use cache"` and tagged; server actions call `updateTag` after
writes. Pages that read route params render inside `<Suspense>`.

## Getting started

```bash
npm install
npm run db:reset   # creates data/local.db and loads starter recipes
npm run dev        # http://localhost:3000
```

Other scripts: `npm run db:push` (apply schema changes), `npm run db:seed` (reload
starter data — wipes the database), `npm run db:studio`, `npm run typecheck`,
`npm run lint`, `npm test` (unit conversion, costing, shop-local time, stock levels, order schedule).

After reseeding while the dev server is running, restart it so cached reads refresh.

## Layout

```
src/app/(app)/        pages inside the app shell (Today, Recipes, Playbook, Stock, Plan)
src/app/bar/          bar mode, outside the shell
src/components/       shell and shared UI
src/db/               Drizzle schema and client
src/lib/recipes/      queries (cached), actions (server), mutations, validation, costs
src/lib/stock/        items, vendors, prices: queries, actions, validation
src/lib/playbook/     procedures, checklists, runs, shop-local time helpers
src/lib/inventory/    stock levels, counts, pars, waste
src/lib/ordering/     order schedule, purchase orders, receiving
src/lib/units.ts      unit conversion (standard + shop-defined units)
src/lib/costing.ts    pure recipe costing, tested in costing.test.ts
src/lib/session.ts    placeholder current user — replace with real auth
scripts/seed.ts       starter data
```

## Not yet

- Sign-in and roles: every request acts as the owner (`src/lib/session.ts`). Checklists
  ask for a name on each device instead.
- Invoice capture: prices are entered by hand; receiving doesn't update prices yet.
- POS connection: on-hand doesn't yet subtract sales between counts.
- Photos and video on recipes and steps.
- Offline support.
