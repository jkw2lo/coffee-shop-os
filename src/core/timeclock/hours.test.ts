import { describe, expect, it } from "vitest";
import { formatDuration, shiftStatus, weekGrid, weekStart, workedMinutes, type Shift } from "./hours";

const H = 3_600_000;
const base = Date.UTC(2026, 11, 7, 14, 0); // Mon 9:00 in New York
const shift = (over: Partial<Shift>): Shift => ({
  id: "1",
  userId: "u1",
  clockIn: base,
  clockOut: base + 8 * H,
  breakMinutes: 30,
  breakStartedAt: null,
  ...over,
});

describe("workedMinutes", () => {
  it("subtracts breaks", () => {
    expect(workedMinutes(shift({}), base + 9 * H)).toBe(450);
  });
  it("counts open shifts up to now, minus a break in progress", () => {
    expect(workedMinutes(shift({ clockOut: null, breakMinutes: 0 }), base + 2 * H)).toBe(120);
    expect(workedMinutes(shift({ clockOut: null, breakMinutes: 0, breakStartedAt: base + H }), base + 2 * H)).toBe(60);
  });
});

describe("shiftStatus", () => {
  it("reads in, on break, out, and too long", () => {
    expect(shiftStatus(null, base)).toBe("out");
    expect(shiftStatus(shift({}), base)).toBe("out");
    expect(shiftStatus(shift({ clockOut: null }), base + H)).toBe("working");
    expect(shiftStatus(shift({ clockOut: null, breakStartedAt: base }), base + H)).toBe("break");
    expect(shiftStatus(shift({ clockOut: null }), base + 15 * H)).toBe("too_long");
  });
});

describe("weeks", () => {
  it("starts on Monday", () => {
    expect(weekStart("2026-12-10")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
  });
  it("totals each person's day in the shop's timezone", () => {
    const { days, grid } = weekGrid(
      [shift({}), shift({ id: "2", clockIn: base + 24 * H, clockOut: base + 28 * H, breakMinutes: 0 })],
      "2026-12-07",
      "America/New_York",
      base + 48 * H,
    );
    expect(days[0]).toBe("2026-12-07");
    expect(grid.get("u1")).toMatchObject({ "2026-12-07": 450, "2026-12-08": 240 });
  });
  it("formats hours", () => {
    expect(formatDuration(450)).toBe("7:30");
    expect(formatDuration(5)).toBe("0:05");
  });
});

describe("shop time", () => {
  it("round-trips through the shop's timezone, across daylight saving", async () => {
    const { shopTimeToMs, msToShopTime } = await import("./hours");
    const ms = shopTimeToMs("2026-12-07", "09:00", "America/New_York");
    expect(ms).toBe(Date.UTC(2026, 11, 7, 14, 0));
    expect(msToShopTime(ms, "America/New_York")).toEqual({ date: "2026-12-07", time: "09:00" });
    expect(shopTimeToMs("2026-07-01", "09:00", "America/New_York")).toBe(Date.UTC(2026, 6, 1, 13, 0));
    expect(msToShopTime(shopTimeToMs("2026-03-01", "18:30", "Asia/Shanghai"), "Asia/Shanghai")).toEqual({ date: "2026-03-01", time: "18:30" });
  });
});
