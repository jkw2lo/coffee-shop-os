# src/core

Plain logic with no server, database connection, React or Next.js: costing,
units, money and currency, dates and timers, sales file reading, CSV, the
mascot, help text, starter content and validation.

It's kept apart so the offline edition (a separate project) can copy this
folder as is, along with `src/db/schema.ts` and `src/i18n/`. A fix made here
can be carried over the same way.

## Rules (checked by `npm run lint`)

Files here may import only:

- other files in `src/core`
- `@/db/schema` (table shapes and constants, not the database connection)
- `@/i18n/translate`
- packages that run anywhere (zod, qrcode-generator)

Anything that reads or writes the database, uses the signed-in user, or
renders UI belongs in `src/lib` or `src/components`, and passes data in.
