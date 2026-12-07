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
`npm run lint`, `npm test` (unit conversion and costing).

After reseeding while the dev server is running, restart it so cached reads refresh.

## Layout

```
src/app/(app)/        pages inside the app shell (Today, Recipes, Playbook, Stock, Plan)
src/app/bar/          bar mode, outside the shell
src/components/       shell and shared UI
src/db/               Drizzle schema and client
src/lib/recipes/      queries (cached), actions (server), mutations, validation, costs
src/lib/stock/        items, vendors, prices: queries, actions, validation
src/lib/units.ts      unit conversion (standard + shop-defined units)
src/lib/costing.ts    pure recipe costing, tested in costing.test.ts
src/lib/session.ts    placeholder current user — replace with real auth
scripts/seed.ts       starter data
```

## Not yet

- Sign-in and roles: every request acts as the owner (`src/lib/session.ts`).
- Invoice capture: prices are entered by hand for now.
- Photos and video on recipes and steps.
- Offline support.
