<h1 align="center">
  <img src="docs/screenshots/icon.png" width="72" alt="" /><br />
  Shop OS
</h1>

<p align="center"><b>The back-of-house app for independent coffee shops.</b></p>

<p align="center">
  Recipes, daily checklists, stock, ordering, menus and a time clock in one calm place,
  built for the iPad on the bar and the phone in your apron. In English and Simplified Chinese.
</p>

<p align="center"><sub>Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · SQLite with Drizzle</sub></p>

<p align="center">
  <a href="https://codespaces.new/jkw2lo/coffee-shop-os?quickstart=1"><img src="https://github.com/codespaces/badge.svg" alt="Open in GitHub Codespaces" /></a>
</p>

<p align="center">
  <img src="docs/screenshots/today.webp" alt="The Today screen: a greeting from the shop mascot, the time clock, and a list of everything that needs attention" width="100%" />
</p>

## Try it in two minutes

1. Click **Open in GitHub Codespaces** above (free with any GitHub account), then
   **Create codespace**.
2. Give it a couple of minutes the first time while it installs and loads a sample
   coffee shop. The app opens in a new tab when it's ready. If it doesn't, open the
   **Ports** tab and click the globe next to port 3000.
3. Tap anyone to sign in, no PIN needed. **Casey** (owner) sees everything; Maya,
   Leo, Ana and Pat show what a manager, shift lead, barista and bookkeeper see.

The codespace runs in demo mode: uploads, team and PIN changes, shop settings and the AI
key are turned off. Run `npm run db:reset` in its terminal to start the sample shop over.

## A look around

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/recipes.webp" alt="Recipe list grouped by category, with on-menu and sold-out badges" /><br /><sub><b>Recipes</b> with sizes, allergens and what's on today's menu</sub></td>
    <td width="50%"><img src="docs/screenshots/recipe.webp" alt="Latte recipe with ingredients per size, cost per serving and margin" /><br /><sub><b>Costing</b> rolled up through sub-recipes, with margin per size</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/menu.webp" alt="Winter menu with board names, featured stars and a sold-out switch" /><br /><sub><b>Seasonal menus</b>: customer-facing names, featured items, sold out in one tap</sub></td>
    <td><img src="docs/screenshots/menu-board.webp" alt="Menu board designer showing a chalkboard-style TV menu" /><br /><sub><b>Menu boards</b> that follow whatever's on, ready for a TV</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/bar-mode.webp" alt="Bar mode on a tablet: big recipe tiles on a dark background" /><br /><sub><b>Bar mode</b>: big, high-contrast recipes for the shared tablet</sub></td>
    <td><img src="docs/screenshots/plan.webp" alt="Plan overview with net sales, food cost percentage, waste and a sales chart" /><br /><sub><b>Plan</b>: sales, food cost %, waste and top sellers from POS exports</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/step-through.webp" alt="Step-through mode on a tablet: one big step with a running ten-minute timer" /><br /><sub><b>Step through</b> any procedure full screen: tap to tick each step off, with timers that keep running while you work</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/brand-studio.webp" alt="Brand studio with cups, bags, napkins, cards, menu boards, promos, stickers, labels, signs and social posts" /><br /><sub><b>Brand studio</b>: every design uses your kit and recipes, from cups and menu boards to stickers, allergen labels, a Wi-Fi sign and Instagram posts</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/logo-set.webp" alt="Logo set: full colour, reversed, one colour, avatar and app icon" /><br /><sub><b>Logo set and brand guide</b> to hand to printers and designers</sub></td>
    <td><img src="docs/screenshots/appearance.webp" alt="Colour themes and the hand-drawn shop mascot" /><br /><sub><b>Make it yours</b>: colour themes, larger text and a mascot coworker in three drawing styles</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/timeclock.webp" alt="Time clock with a weekly timesheet" /><br /><sub><b>Time clock</b> with breaks and weekly timesheets to check payroll against</sub></td>
    <td></td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/today-phone.webp" alt="Today on a phone" /><br /><sub><b>On a phone</b>: only what needs attention</sub></td>
    <td width="33%"><img src="docs/screenshots/checklist-phone.webp" alt="A checklist on a phone with temperature readings and plus/minus buttons" /><br /><sub><b>Checklists</b> with quick readings and "same as last"</sub></td>
    <td width="33%"><img src="docs/screenshots/today-phone-zh.webp" alt="Today in Simplified Chinese" /><br /><sub><b>简体中文</b>: every screen, per person</sub></td>
  </tr>
</table>

## Highlights

- **Today shows only what needs doing**: late checklists, low stock, orders due,
  equipment problems and changes to read, each one tap from where to act.
- **Fast to use on touch screens**: −/+ nudges and "same as last" on readings, Enter jumps to
  the next count, favourite waste entries, big touch targets. It installs to the home screen.
- **Recipes and menus connected**: what staff call a drink and what the board calls it
  can differ. Seasonal menus switch on and off by date, and the menu board follows.
- **Step-through procedures**: a full-screen guide, one step per slide. Tap to tick a
  step off and move on, with built-in timers that keep running while you work.
- **A whole brand from one kit**: logo versions, a printable brand guide, and cups, bags,
  stickers, shelf and allergen labels, signs, menu boards and Instagram posts that all
  update when you change a colour or a price.
- **Roles that match a real shop**: owner, manager, shift lead, staff and bookkeeper each
  see what they need, enforced on every page and action.
- **Optional AI on top, never instead**: with an Anthropic API key, Claude finds trending
  drinks on the web and runs a "pulse check" across the records. Without a key, it hands
  you a ready-made prompt. The rule-based alerts never depend on it.

<details>
<summary><b>Everything that's built</b></summary>

- **App shell** — sidebar on tablets and laptops, bottom tabs on phones, six sections
  (Today, Recipes, Playbook, Stock, Plan, Brand). Unbuilt sections show their planned scope.
- **Info tips** — a small (i) beside each section and feature explains what it's for, on
  hover, focus or tap. All the wording lives in `src/lib/help.ts`.
- **Feature modes** (Settings → Features) — the owner picks Essentials (recipes, bar mode
  and daily checklists), Operations (adds procedures, training, equipment, vendors, costing,
  inventory and ordering) or Everything (adds sales reports and the brand studio), then
  switches single features on or off. Switched-off features leave the menus, tabs, Today and
  the setup guide; their pages say they're off, and no data is deleted. Shops that never
  choose keep everything on.
- **Step by step** — a fourth mode that starts with just recipes. As the shop reaches
  milestones (5 recipes, checklists done on 5 days, 3 procedures…), Today suggests the next
  feature with progress toward it; the owner turns it on, snoozes it, or rules it out. A
  feature is suggested anyway 14 days after the last one, so skipping never blocks the path.
- **Welcome tour** (`/welcome`, also in the user menu) — one slide per part of the app: what
  it does, who it's for and when to skip it. The owner ticks what they want as they go, or
  starts step by step. New shops land here after creating the owner account.
- **Simplified Chinese** — every screen, message, print page and CSV heading. Each person
  picks a language in the user menu (also on the sign-in screen), so a shared tablet follows
  whoever is signed in. Translations live in `src/i18n/zh-CN.ts`, keyed by the English text;
  a test fails if any string the app shows is missing. Starter recipes and checklists are
  created in the owner's language, and recipe spreadsheets can use Chinese column names.
- **Data & exports** (`/data`) — every table behind the app (recipes and sizes, ingredients,
  costs and margins, items, vendors, prices and history, counts, orders, waste, checklist and
  temperature log, procedures, equipment, maintenance, permits, training, sales, team) as a
  sortable, searchable table with CSV download. Each person sees only what their role and the
  shop's features allow.
- **Print** — a recipe binder, a procedures binder, a food safety log for a date range with
  a sign-off line for inspectors, and a vendor order sheet from any order (plus a per-order
  CSV). Pages are print-ready; use the browser's Save as PDF.
- **Full backup** (owner) — one zip with a CSV per dataset and every table as JSON.
  Passwords, PINs, sessions and uploaded photos are left out.
- **Getting started** (`/start`) — a setup guide for owners and managers. Steps tick
  themselves off from real data (team, recipes, checklists, vendors and prices, order days,
  pars and a first count, plus optional equipment and sales); any step can be skipped. A
  banner on Today shows progress until setup is done or hidden, and new shops land here
  after creating the owner account.
- **Starter recipes** (`/start/recipes`) — pick from about 20 common café recipes with
  typical amounts, sizes, prices and steps. Sub-recipes they need (espresso, syrups, cold
  brew) and missing ingredients are added automatically; anything already there is skipped.
- **Recipe spreadsheet import** (`/start/recipes/import`) — one row per ingredient per
  size, saved as CSV from Excel, Numbers or Google Sheets. A template to download, a
  preview with row-numbered problems, and recipes in the file can be used as ingredients.
- **Starter checklists** (`/start/checklists`) — opening, mid-day, closing and weekly deep
  clean, ready to edit.
- **Brand studio** (`/brand`, owners and managers) — a brand kit (upload a logo or make
  one from five styles and coffee icons, five colours with palettes, heading and body
  fonts, contact details, brand voice), a files library for logos, photos and artwork,
  and designs for cups, takeaway bags, napkins, business cards (front and back), menu
  boards (drinks and prices pulled from recipes), promo posters or square posts, stickers
  (circle, rounded or arch, with the logo, mascot or a message), labels (shelf tags,
  grab-and-go labels with made and use-by lines, allergen cards, all filled in from
  recipes), in-store signs (table tent, Wi-Fi card with a scan-to-join QR code, A-frame
  chalkboard, a specials board that follows the live menu) and Instagram posts and
  stories. Every design downloads as PNG or SVG with fonts embedded, or prints.
- **Logo & guide** (`/brand/guide`) — the logo in full colour, reversed, one colour dark
  and light, as a round social avatar and as an app icon, each as PNG or SVG; and a
  one-page brand guide (`/print/brand-guide`) with logos, colour codes, fonts, voice,
  contact details and the mascot, to print or save as PDF.
- **Recipes** — drinks, food and batch recipes with:
  - sizes (12 oz hot, 16 oz iced…) with amounts per size
  - sub-recipes (syrups, cold brew, espresso) nested to any depth, with loop protection
  - allergens rolled up from ingredients through sub-recipes
  - batch scaling (×0.5 to ×4) with g→kg and ml→L conversion
  - version history with a "what changed" note on every save
  - draft / published / archived, duplicate, print
  - an editor with inline "add new item"
- **Menus** (`/recipes/menus`) — an all-day menu plus seasonal ones (spring, summer, fall,
  winter, special) that go live and end by date. Each item can have a board name and
  description for customers (staff still see the recipe name), a section, a featured star
  and a sold-out switch shift leads can flip. Seasonal ideas (pumpkin spice, peppermint
  mocha, gingerbread, lavender honey, brown sugar shaken espresso, espresso tonic…) add the
  recipe and its syrup in one tap. Menu boards can follow every recipe, whatever is on
  now, or one menu. Recipes and bar mode show what's on the menu and what's sold out.
- **Bar mode** (`/bar`) — full-screen, large-text recipes for a shared bar tablet;
  swipe or use the arrow keys to move between recipes.
- **Time clock** (`/timeclock`, and a card on Today) — clock in, breaks and clock out;
  managers see a weekly grid, fix missed punches with a required note, and export a CSV.
  It's a record to check payroll against, not a payroll system.
- **Appearance** (`/appearance`) — each person picks a colour theme (Espresso, Matcha,
  Berry, Ocean, Citrus, Slate or the brand colour) and larger text. Owners and managers
  design the shop mascot (cup, bean, cat or muffin, a colour and an accessory) in one of
  three drawing styles (hand-drawn, sticker or soft flat). It greets people on Today,
  reacts to how the shift is going, blinks and bobs, and can appear on stickers, signs
  and posts.
- **AI helper** (`/assistant`, optional) — with an Anthropic API key (Settings → AI
  helper, or `ANTHROPIC_API_KEY` on the server), a trend radar searches the web for
  seasonal and viral drinks and matches them to what the shop stocks, with "add as draft
  recipe"; a pulse check reads four weeks of records (no staff names) for patterns the
  rule-based alerts miss. Without a key, both offer a ready-made prompt to paste into
  Claude. Uses `claude-opus-5-5` with server-side refusal fallbacks
  (`fallbacks: "default"`). Nothing else depends on it.
- **Quicker daily entry** — checklist readings with −/+ nudges, "same as last" and Enter
  to jump to the next reading; quick-pick corrective actions; counts that jump to the next
  item on Enter; "often logged" waste shortcuts; reason chips for short deliveries; bigger
  touch targets on phones and tablets; installable to the home screen.
- **Playbook → Today** — the checklists due today (in the shop's timezone) with live
  progress and late flags; also shown on the Today screen.
- **Checklists** — opening, mid-day, closing and weekly lists with days, a time window,
  and items that are tick boxes, temperatures, number readings or notes. Readings have
  limits; anything out of range is flagged and needs a corrective action before sign-off.
  Entries save as they're made (several devices can share one run) and record who did
  them; sign-off locks the run, and a manager can reopen it.
- **Procedures** — step-by-step SOPs with tips and warnings, version history, and links
  from checklist items ("How to"). Steps can carry a timer (suggested automatically when
  the text mentions a wait, like "steep 15 minutes").
- **Step through** (`/guide/[id]`) — full-screen, one step at a time: tap anywhere to tick
  a step off and go on, swipe or use the arrow keys, run timers that chime when done and
  keep going between steps, and keep the screen awake.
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

</details>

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

## Run it on your own computer

Needs Node.js 20.9 or newer.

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

### Try it as a brand-new shop

`npm run dev:fresh` runs a second, empty copy at http://fresh.localhost:3001 beside the
demo. It has its own database (`data/fresh.db`) and photos folder, so you can go through
first-time setup without touching the sample shop. Using `fresh.localhost` keeps its
sign-in separate from the demo's. `npm run db:fresh` wipes it to start over (stop
`dev:fresh` first).

## Layout

```
src/app/(app)/        pages inside the app shell (Today, Recipes, Playbook, Stock, Plan)
src/app/bar/          bar mode, outside the shell
src/components/       shell and shared UI
src/db/               Drizzle schema and client
src/core/             plain logic shared with the offline edition (see src/core/README.md)
docs/shop-file.md     the shop file: backup format both editions read
src/lib/recipes/      queries (cached), actions (server), mutations, validation, costs
src/lib/stock/        items, vendors, prices: queries, actions, validation
src/lib/playbook/     procedures, checklists, runs, shop-local time helpers
src/lib/inventory/    stock levels, counts, pars, waste
src/lib/ordering/     order schedule, purchase orders, receiving
src/lib/sales/        CSV parsing, sales import, POS-to-recipe matching
src/core/usage.ts     sales → ingredient usage, variance (tested)
src/lib/reports/      sales report and variance report
src/core/units.ts     unit conversion (standard + shop-defined units)
src/core/costing.ts   pure recipe costing, tested in costing.test.ts
src/i18n/             language setup, translator, Simplified Chinese dictionary (tested)
src/lib/data/         datasets, CSV, zip backup
src/app/print/        print pages (binders, food safety log, order sheet)
src/core/features.ts  feature list, modes, and which feature each path needs (tested)
src/lib/setup/        setup guide progress, starter recipes and checklists, CSV recipe import
src/lib/brand/        brand kit, design options, menu board layout, queries and actions
src/components/brand/ logo maker, design artwork (SVG), editors, PNG/SVG export
src/lib/menus/        menus, seasons (tested), live menu and board queries, actions
src/lib/timeclock/    shift maths (tested), queries, clock and edit actions
src/lib/ai/           optional AI helper: prompts (tested), shop snapshot, Claude calls, actions
src/core/mascot.ts    mascot options and greeting rules (tested)
src/core/appearance.ts colour themes and text size
src/lib/auth/         sessions, PIN/password hashing, role permissions, sign-in actions
src/lib/session.ts    getCurrentUser / requireCapability for pages and actions
src/proxy.ts          redirects signed-out visitors to /login
scripts/seed.ts       starter data
```

## Not yet

- Invoice capture: prices are entered by hand; receiving doesn't update prices yet.
- Live POS connection: sales come in by CSV export for now.
- Video on recipes and steps.
- Brand files take PNG, JPEG and WebP only; PDF, SVG and AI files need a PNG copy.
- Cup and bag designs are mockups. Printers fit the art to their own templates.
- Offline support.
