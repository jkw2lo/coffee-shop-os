import type { Cell, Column, ColumnType } from "./datasets";

/** A cell as plain text for a spreadsheet. Dates use the shop's timezone. */
export function formatCell(
  value: Cell,
  type: ColumnType = "text",
  opts: { timeZone: string; yes: string; no: string },
): string {
  if (value === null || value === undefined || value === "") return "";
  switch (type) {
    case "bool":
      return value ? opts.yes : opts.no;
    case "money":
      return typeof value === "number" ? value.toFixed(2) : String(value);
    case "percent":
      return typeof value === "number" ? (value * 100).toFixed(1) : String(value);
    case "datetime":
      return typeof value === "number"
        ? new Intl.DateTimeFormat("sv-SE", {
            timeZone: opts.timeZone,
            dateStyle: "short",
            timeStyle: "short",
          }).format(value)
        : String(value);
    default:
      return String(value);
  }
}

function quote(s: string) {
  return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV with a byte-order mark, so Excel opens accents and Chinese correctly.
 * Cells that start with = + - @ are prefixed with ' so spreadsheets don't run them as formulas.
 */
export function toCsv(
  columns: (Column & { header: string })[],
  rows: Record<string, Cell>[],
  opts: { timeZone: string; yes: string; no: string },
): string {
  const lines = [columns.map((c) => quote(c.header)).join(",")];
  for (const row of rows) {
    lines.push(
      columns
        .map((c) => {
          let s = formatCell(row[c.key] ?? null, c.type, opts);
          if (c.type === "text" || !c.type) s = s.replace(/^([=+\-@\t])/, "'$1");
          return quote(s);
        })
        .join(","),
    );
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}
