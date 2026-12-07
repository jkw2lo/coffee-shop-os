import { describe, expect, it } from "vitest";
import { extractSales, guessColumns, parseCsv, parseDate, parseNumber, posKey } from "./csv";

describe("parseCsv", () => {
  it("handles quotes, commas inside quotes, escaped quotes and CRLF", () => {
    const text = '﻿Date,Item,Notes\r\n2026-12-01,"Latte, oat","said ""hi"""\r\n\r\n2026-12-02,Mocha,\n';
    expect(parseCsv(text)).toEqual([
      ["Date", "Item", "Notes"],
      ["2026-12-01", "Latte, oat", 'said "hi"'],
      ["2026-12-02", "Mocha", ""],
    ]);
  });
});

describe("guessColumns", () => {
  it("recognises a Square-style item sales export", () => {
    const headers = ["Date", "Time", "Category", "Item", "Qty", "Price Point Name", "Gross Sales", "Net Sales"];
    expect(guessColumns(headers)).toEqual({ date: 0, item: 3, quantity: 4, variant: 5, netSales: 7 });
  });

  it("recognises other common names", () => {
    const g = guessColumns(["Business Date", "Menu Item", "Size", "Quantity", "Net Amount"]);
    expect(g).toEqual({ date: 0, item: 1, variant: 2, quantity: 3, netSales: 4 });
  });
});

describe("parseDate", () => {
  it("reads ISO, US and month-name dates", () => {
    expect(parseDate("2026-12-05")).toBe("2026-12-05");
    expect(parseDate("2026-12-05T08:30:00")).toBe("2026-12-05");
    expect(parseDate("12/5/2026")).toBe("2026-12-05");
    expect(parseDate("12/05/26 9:41 AM")).toBe("2026-12-05");
    expect(parseDate("Dec 5, 2026")).toBe("2026-12-05");
    expect(parseDate("December 5 2026")).toBe("2026-12-05");
  });

  it("rejects nonsense", () => {
    expect(parseDate("tomorrow")).toBeNull();
    expect(parseDate("13/40/2026")).toBeNull();
  });
});

describe("parseNumber", () => {
  it("reads money and quantities", () => {
    expect(parseNumber("$1,234.50")).toBe(1234.5);
    expect(parseNumber("(3.00)")).toBe(-3);
    expect(parseNumber("-2")).toBe(-2);
    expect(parseNumber("12")).toBe(12);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("n/a")).toBeNull();
  });
});

describe("extractSales", () => {
  it("sums rows per day, item and size, and counts skipped rows", () => {
    const rows = [
      ["2026-12-01", "Latte", "12 oz", "2", "$9.50"],
      ["2026-12-01", "latte", "12 oz", "1", "$4.75"],
      ["2026-12-01", "Latte", "16 oz", "1", "$5.25"],
      ["", "Latte", "12 oz", "1", "$4.75"],
      ["2026-12-01", "Mocha", "", "x", "$5"],
    ];
    const { sales, skipped } = extractSales(rows, { date: 0, item: 1, variant: 2, quantity: 3, netSales: 4 });
    expect(skipped).toBe(2);
    expect(sales).toEqual([
      { date: "2026-12-01", item: "Latte", variant: "12 oz", quantity: 3, netSales: 14.25 },
      { date: "2026-12-01", item: "Latte", variant: "16 oz", quantity: 1, netSales: 5.25 },
    ]);
  });
});

describe("posKey", () => {
  it("ignores case and extra spaces", () => {
    expect(posKey(" Vanilla  Latte", "12 OZ")).toBe(posKey("vanilla latte", "12 oz"));
  });
});
