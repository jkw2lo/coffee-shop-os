import { describe, expect, it } from "vitest";
import { nextDeliveryDay, nextOrderDay } from "./schedule";

// 2026-12-07 is a Monday.
const monday = (minutes: number) => ({ date: "2026-12-07", weekday: "mon" as const, minutes });

describe("nextOrderDay", () => {
  it("is today before the cutoff", () => {
    expect(nextOrderDay(["mon", "thu"], "12:00", monday(9 * 60))).toEqual({
      date: "2026-12-07",
      isToday: true,
      cutoffMinutes: 720,
    });
  });

  it("moves to the next order day after the cutoff", () => {
    expect(nextOrderDay(["mon", "thu"], "12:00", monday(13 * 60))?.date).toBe("2026-12-10");
  });

  it("wraps to next week", () => {
    expect(nextOrderDay(["mon"], "12:00", monday(13 * 60))?.date).toBe("2026-12-14");
  });

  it("is today all day without a cutoff", () => {
    expect(nextOrderDay(["mon"], null, monday(23 * 60))?.isToday).toBe(true);
  });

  it("is null without order days", () => {
    expect(nextOrderDay([], null, monday(0))).toBeNull();
  });
});

describe("nextDeliveryDay", () => {
  it("finds the first delivery day after ordering", () => {
    expect(nextDeliveryDay(["tue", "fri"], "2026-12-07")).toBe("2026-12-08");
    expect(nextDeliveryDay(["mon"], "2026-12-07")).toBe("2026-12-14");
    expect(nextDeliveryDay([], "2026-12-07")).toBeNull();
  });
});
