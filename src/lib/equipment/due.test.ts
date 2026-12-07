import { describe, expect, it } from "vitest";
import { daysBetween, describeDays, expiryStatus, maintenanceDue } from "./due";

describe("daysBetween", () => {
  it("counts calendar days across months", () => {
    expect(daysBetween("2026-11-30", "2026-12-07")).toBe(7);
    expect(daysBetween("2026-12-07", "2026-12-01")).toBe(-6);
  });
});

describe("maintenanceDue", () => {
  const today = "2026-12-07";

  it("is due today when never done", () => {
    expect(maintenanceDue(null, 90, today)).toEqual({ dueDate: today, daysLeft: 0, status: "due" });
  });

  it("is overdue past the interval", () => {
    expect(maintenanceDue("2026-09-01", 90, today)).toMatchObject({ dueDate: "2026-11-30", status: "overdue", daysLeft: -7 });
  });

  it("is soon within a week, ok after that", () => {
    expect(maintenanceDue("2026-11-10", 30, today).status).toBe("soon");
    expect(maintenanceDue("2026-12-01", 30, today).status).toBe("ok");
  });
});

describe("expiryStatus", () => {
  const today = "2026-12-07";

  it("grades how close an expiry is", () => {
    expect(expiryStatus("2026-12-01", today)).toEqual({ status: "expired", daysLeft: -6 });
    expect(expiryStatus("2026-12-20", today).status).toBe("urgent");
    expect(expiryStatus("2027-01-30", today).status).toBe("soon");
    expect(expiryStatus("2027-06-01", today).status).toBe("ok");
    expect(expiryStatus(null, today)).toEqual({ status: "none", daysLeft: null });
  });
});

describe("describeDays", () => {
  it("reads naturally", () => {
    expect(describeDays(0)).toBe("today");
    expect(describeDays(1)).toBe("tomorrow");
    expect(describeDays(5)).toBe("in 5 days");
    expect(describeDays(-3)).toBe("3 days ago");
  });
});
