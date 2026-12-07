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

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4,
Drizzle ORM on SQLite (libSQL), Zod.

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
`npm run lint`.

After reseeding while the dev server is running, restart it so cached reads refresh.

## Layout

```
src/app/(app)/        pages inside the app shell (Today, Recipes, Playbook, Stock, Plan)
src/app/bar/          bar mode, outside the shell
src/components/       shell and shared UI
src/db/               Drizzle schema and client
src/lib/recipes/      queries (cached), actions (server), mutations, validation, helpers
src/lib/session.ts    placeholder current user — replace with real auth
scripts/seed.ts       starter data
```

## Not yet

- Sign-in and roles: every request acts as the owner (`src/lib/session.ts`).
- Costing: items have no prices yet; arrives with vendors and invoices.
- Photos and video on recipes and steps.
- Offline support.
