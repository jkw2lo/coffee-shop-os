import { describe, expect, it } from "vitest";
import {
  compatibleUnits,
  convert,
  customUnitMap,
  isCountUnit,
} from "./units";

const custom = customUnitMap([
  { name: "pump", quantity: 7.5, unit: "ml" },
  { name: "scoop", quantity: 30, unit: "g" },
]);

describe("convert", () => {
  it("converts within a dimension", () => {
    expect(convert(1, "kg", "g")).toBe(1000);
    expect(convert(1, "L", "ml")).toBe(1000);
    expect(convert(1, "lb", "oz")).toBeCloseTo(16, 6);
    expect(convert(1, "gal", "fl oz")).toBeCloseTo(128, 6);
    expect(convert(2, "dozen", "each")).toBe(24);
  });

  it("accepts aliases and any case", () => {
    expect(convert(1, "Liters", "ML")).toBe(1000);
    expect(convert(32, "floz", "ml")).toBeCloseTo(946.35, 2);
    expect(convert(3, "ea", "each")).toBe(3);
  });

  it("refuses to cross dimensions", () => {
    expect(convert(1, "ml", "g")).toBeNull();
    expect(convert(1, "each", "g")).toBeNull();
  });

  it("uses custom units, including plurals", () => {
    expect(convert(2, "pump", "ml", custom)).toBe(15);
    expect(convert(2, "pumps", "L", custom)).toBeCloseTo(0.015, 6);
    expect(convert(1, "scoop", "kg", custom)).toBeCloseTo(0.03, 6);
  });

  it("treats unknown units as only equal to themselves", () => {
    expect(convert(2, "shot", "shot")).toBe(2);
    expect(convert(2, "shots", "shot")).toBe(2);
    expect(convert(2, "pump", "ml")).toBeNull();
    expect(convert(1, "shot", "ml")).toBeNull();
  });
});

describe("compatibleUnits", () => {
  it("lists standard and custom units of the same dimension", () => {
    const units = compatibleUnits("ml", custom);
    expect(units).toContain("L");
    expect(units).toContain("fl oz");
    expect(units).toContain("pump");
    expect(units).not.toContain("g");
  });
});

describe("isCountUnit", () => {
  it("knows serving-style units", () => {
    expect(isCountUnit("each")).toBe(true);
    expect(isCountUnit("shot")).toBe(true);
    expect(isCountUnit("L")).toBe(false);
    expect(isCountUnit(null)).toBe(false);
  });
});
