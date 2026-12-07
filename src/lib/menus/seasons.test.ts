import { describe, expect, it } from "vitest";
import { hemisphereFor, menuStatus, nextSeason, seasonDates, seasonOf } from "./seasons";

describe("seasons", () => {
  it("knows the hemisphere from the timezone", () => {
    expect(hemisphereFor("America/New_York")).toBe("north");
    expect(hemisphereFor("Asia/Shanghai")).toBe("north");
    expect(hemisphereFor("Australia/Melbourne")).toBe("south");
    expect(hemisphereFor("America/Argentina/Buenos_Aires")).toBe("south");
  });

  it("flips seasons in the south", () => {
    expect(seasonOf("2026-12-07", "north")).toBe("winter");
    expect(seasonOf("2026-12-07", "south")).toBe("summer");
    expect(seasonOf("2026-10-01", "north")).toBe("fall");
    expect(nextSeason("winter")).toBe("spring");
  });

  it("suggests the current or next run of a season", () => {
    expect(seasonDates("winter", "2026-12-07", "north")).toEqual({ startsOn: "2026-12-01", endsOn: "2027-02-28" });
    expect(seasonDates("winter", "2027-01-15", "north")).toEqual({ startsOn: "2026-12-01", endsOn: "2027-02-28" });
    expect(seasonDates("spring", "2026-12-07", "north")).toEqual({ startsOn: "2027-03-01", endsOn: "2027-05-31" });
    expect(seasonDates("summer", "2026-12-07", "south")).toEqual({ startsOn: "2026-12-01", endsOn: "2027-02-28" });
    expect(seasonDates("fall", "2026-12-07", "north")).toEqual({ startsOn: "2027-09-01", endsOn: "2027-11-30" });
  });

  it("works out whether a menu is on", () => {
    const m = { active: true, startsOn: "2026-12-01", endsOn: "2027-02-28" };
    expect(menuStatus(m, "2026-12-07")).toBe("live");
    expect(menuStatus(m, "2026-11-20")).toBe("upcoming");
    expect(menuStatus(m, "2027-03-01")).toBe("ended");
    expect(menuStatus({ ...m, active: false }, "2026-12-07")).toBe("off");
    expect(menuStatus({ active: true, startsOn: null, endsOn: null }, "2030-01-01")).toBe("live");
  });
});
