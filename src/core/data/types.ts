/** The shape of data the app exports and imports as spreadsheets. */
export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;
export type ColumnType = "text" | "number" | "money" | "percent" | "date" | "datetime" | "bool";
export type Column = { key: string; label: string; type?: ColumnType };
