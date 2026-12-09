import { describe, expect, it } from "vitest";
import type { ShopFile } from "@/core/shop-file";
import { daysSince, shiftShopFile } from "./shift-dates";

const file = {
  format: "shop-os",
  version: 1,
  exportedAt: "2026-12-09T19:00:00.000Z",
  exportedBy: { edition: "full", appVersion: "demo" },
  shop: { name: "Main shop", timezone: "America/New_York", currency: "USD" },
  photos: [],
  tables: {
    checklist_runs: [{ id: "r1", date: "2026-12-30", startedAt: Date.parse("2026-12-30T12:00:00Z"), note: "2026-12-30 shift", count: 12 }],
  },
} as unknown as ShopFile;

describe("sample dates", () => {
  it("counts whole days from the export", () => {
    expect(daysSince("2026-12-09T19:00:00.000Z", "2027-01-03")).toBe(25);
    expect(daysSince("2026-12-09T19:00:00.000Z", "2026-12-09")).toBe(0);
  });

  it("moves dates and timestamps forward, across months and years, and leaves other values", () => {
    const [run] = shiftShopFile(file, 3).tables.checklist_runs;
    expect(run.date).toBe("2027-01-02");
    expect(run.startedAt).toBe(Date.parse("2027-01-02T12:00:00Z"));
    expect(run.note).toBe("2026-12-30 shift");
    expect(run.count).toBe(12);
  });
});
