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
- **Equipment** — each machine with make, model, serial, warranty, manual and who
  services it; repeating maintenance tasks with due dates ("Done" logs it), repairs with
  cost, and "Report a problem" for anyone on shift, which managers resolve.
- **Compliance** — permits, licenses, inspections, insurance and food handler cards with
  expiry status; anything expiring within 30 days shows on Today.
- **Training** — paths built from procedures, recipes and hands-on tasks; trainees mark
  steps learned, managers sign off what they've watched; a skills matrix shows who's
  trained on what.
- **Read receipts** — saving a recipe or procedure can ask the team to read the change;
  staff see it on Today and confirm it, managers see who hasn't.
- **Step photos** — attach a photo to any recipe or procedure step (shrunk in the
  browser, stored in `data/uploads`, shown only to signed-in people).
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
- **Plan → Sales data** — import an item sales CSV exported from the POS (Square, Toast,
  Clover…). Columns are detected automatically; re-importing the same dates replaces
  them. Each POS item is matched once to a recipe and size (or marked "not a recipe").
- **Plan → Overview** — net sales, food & packaging cost % from recipes, waste, deliveries
  received, sales by day and top sellers for the last 7, 14 or 30 days.
- **Plan → Variance** — between two counts: opening + received − waste − what sales
  should have used, compared with the closing count, in units and dollars.
- Imported sales also lower estimated on-hand stock between counts.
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

## Signing in

Everyone signs in on the shop tablet by tapping their name and entering a PIN. Owners,
managers and bookkeepers can also sign in with email and password from anywhere. Roles
(owner, manager, shift lead, staff, bookkeeper) decide what each person sees and can
change; the rules live in `src/lib/auth/permissions.ts`. The owner manages people under
Settings → Team.

A fresh database with no accounts opens a first-run setup page for the owner.

### Demo accounts (seed data only)

`npm run db:seed` creates one account per role. Change or deactivate them before real use.

| Name  | Role       | PIN  | Email               |
| ----- | ---------- | ---- | ------------------- |
| Casey | Owner      | 1234 | owner@example.com   |
| Maya  | Manager    | 2222 | manager@example.com |
| Leo   | Shift lead | 3333 | —                   |
| Ana   | Staff      | 4444 | —                   |
| Pat   | Bookkeeper | 5555 | books@example.com   |

The demo password for the email accounts is `demo-password-123`.

## Getting started

```bash
npm install
npm run db:reset   # creates data/local.db and loads starter recipes
npm run dev        # http://localhost:3000
```

Other scripts: `npm run db:push` (apply schema changes), `npm run db:seed` (reload
starter data — wipes the database; `npm run db:seed -- --upkeep-only` or `-- --training-only`
replaces just the equipment and compliance, or training, records), `npm run db:studio`, `npm run typecheck`,
`npm run lint`, `npm test` (unit conversion, costing, time, stock levels, orders, auth, CSV, usage).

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
src/lib/sales/        CSV parsing, sales import, POS-to-recipe matching
src/lib/usage.ts      sales → ingredient usage, variance (tested)
src/lib/reports/      sales report and variance report
src/lib/units.ts      unit conversion (standard + shop-defined units)
src/lib/costing.ts    pure recipe costing, tested in costing.test.ts
src/lib/auth/         sessions, PIN/password hashing, role permissions, sign-in actions
src/lib/session.ts    getCurrentUser / requireCapability for pages and actions
src/proxy.ts          redirects signed-out visitors to /login
scripts/seed.ts       starter data
```

## Not yet

- Invoice capture: prices are entered by hand; receiving doesn't update prices yet.
- Live POS connection: sales come in by CSV export for now.
- Photos and video on recipes and steps.
- Offline support.
