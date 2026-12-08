import { describe, expect, it } from "vitest";
import {
  addDays,
  checklistStatus,
  formatShopDate,
  isOutOfRange,
  shopNow,
  weekdayOf,
} from "./time";

describe("shopNow", () => {
  it("uses the shop's timezone, not UTC", () => {
    // 03:30 UTC on Dec 7 is still Dec 6 at 22:30 in New York.
    const at = new Date("2026-12-07T03:30:00Z");
    expect(shopNow("America/New_York", at)).toEqual({
      date: "2026-12-06",
      weekday: "sun",
      minutes: 22 * 60 + 30,
    });
    expect(shopNow("Asia/Tokyo", at).date).toBe("2026-12-07");
  });

  it("reports midnight as minute 0", () => {
    expect(shopNow("UTC", new Date("2026-12-07T00:00:00Z")).minutes).toBe(0);
  });
});

describe("date helpers", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("knows the weekday of a date", () => {
    expect(weekdayOf("2026-12-06")).toBe("sun");
    expect(weekdayOf("2026-12-07")).toBe("mon");
  });

  it("formats a date without timezone drift", () => {
    expect(formatShopDate("2026-12-06")).toBe("Sun, Dec 6");
  });
});

describe("checklistStatus", () => {
  const window = { windowStart: "06:00", windowEnd: "07:00" };

  it("is upcoming before the window and due inside it", () => {
    expect(checklistStatus(window, null, 5 * 60)).toBe("upcoming");
    expect(checklistStatus(window, null, 6 * 60 + 15)).toBe("due");
  });

  it("is in progress once started", () => {
    expect(checklistStatus(window, { completed: false }, 6 * 60 + 30)).toBe("in_progress");
  });

  it("is overdue past the window unless done", () => {
    expect(checklistStatus(window, null, 8 * 60)).toBe("overdue");
    expect(checklistStatus(window, { completed: false }, 8 * 60)).toBe("overdue");
    expect(checklistStatus(window, { completed: true }, 8 * 60)).toBe("done");
  });

  it("is simply due all day without a window", () => {
    expect(checklistStatus({ windowStart: null, windowEnd: null }, null, 23 * 60)).toBe("due");
  });
});

describe("isOutOfRange", () => {
  it("checks min and max, ignoring missing limits", () => {
    expect(isOutOfRange(43, 33, 41)).toBe(true);
    expect(isOutOfRange(30, 33, 41)).toBe(true);
    expect(isOutOfRange(38, 33, 41)).toBe(false);
    expect(isOutOfRange(500, null, 41)).toBe(true);
    expect(isOutOfRange(500, 200, null)).toBe(false);
    expect(isOutOfRange(null, 33, 41)).toBe(false);
  });
});
