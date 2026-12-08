# The shop file

One shop's data in a form both editions read: this full version and the
offline edition. It's how a shop moves between devices or editions.

The code that writes and checks it is `src/core/shop-file.ts` (shared with
the offline edition). The full version writes it as part of
**Data → Download backup**.

## In the backup zip

```
shop.json        the shop file (below)
photos/          the photos named in shop.json "photos"
spreadsheets/    one CSV per dataset, for people (not read back in)
README.txt
```

## shop.json

```json
{
  "format": "shop-os/shop-file",
  "version": 1,
  "exportedAt": "2026-12-08T10:00:00.000Z",
  "exportedBy": { "edition": "full", "appVersion": "1.0.0" },
  "shop": { "name": "Jen's", "timezone": "Asia/Shanghai", "currency": "CNY" },
  "tables": {
    "recipes": [{ "id": "…", "name": "Latte", "createdAt": 1796700000000 }],
    "…": []
  },
  "photos": ["0b9c3c1e-….jpg"]
}
```

- **tables**: every table in `src/db/schema.ts`, by its SQL name, with each
  row keyed by column name as in the schema (camelCase).
- **Dates** are milliseconds since 1970 (UTC). Shop-local days are already
  stored as `"YYYY-MM-DD"` text and stay that way.
- **JSON columns** (allergens, order days, column layouts…) stay as JSON.
- **ids** are the stored UUIDs, so links between tables survive the move.

## Never included

- the `sessions` table
- `passwordHash`, `pinHash`, `pinLength`, `failedAttempts`, `lockedUntil`

After a move, the owner sets their password again, and staff get new PINs.

## Versions

`version` is the format version, not the app version.

- **Same version**: tables or columns were added. Readers ignore what they
  don't know and use defaults for what's missing.
- **New version**: something was renamed or removed, or a value changed
  meaning. Readers refuse files newer than they understand ("made by a newer
  version of the app") and can upgrade older ones.

Change `SHOP_FILE_VERSION` in `src/core/shop-file.ts` only for the second
kind, and note what changed here.

| Version | What changed |
| ------- | ------------ |
| 1       | First version (full edition 1.0.0). |
