import { describe, expect, it } from "vitest";
import { cleanFeatures, featuresForPath, FEATURE_IDS, MODES, modeOf, pathAllowed, toSet } from "./features";

describe("modes", () => {
  it("each build on the one before", () => {
    const e = new Set(MODES.essentials.features);
    expect([...e].every((f) => MODES.operations.features.includes(f))).toBe(true);
    expect(MODES.everything.features).toEqual([...FEATURE_IDS]);
  });

  it("are recognised from a feature list in any order", () => {
    expect(modeOf(["checklists"])).toBe("essentials");
    expect(modeOf([...MODES.operations.features].reverse())).toBe("operations");
    expect(modeOf([...FEATURE_IDS])).toBe("everything");
    expect(modeOf(["checklists", "brand"])).toBe("custom");
    expect(modeOf([])).toBe("custom");
  });
});

describe("cleanFeatures", () => {
  it("drops unknown values and keeps a fixed order", () => {
    expect(cleanFeatures(["brand", "nope", "checklists", 3])).toEqual(["checklists", "brand"]);
    expect(cleanFeatures("everything")).toEqual([]);
  });

  it("builds a lookup", () => {
    expect(toSet(["sales"])).toMatchObject({ sales: true, brand: false });
  });
});

describe("featuresForPath", () => {
  it("maps sections and tabs to the features that unlock them", () => {
    expect(featuresForPath("/playbook")).toEqual(["checklists"]);
    expect(featuresForPath("/playbook/runs/abc")).toEqual(["checklists"]);
    expect(featuresForPath("/playbook/procedures/new")).toEqual(["procedures"]);
    expect(featuresForPath("/playbook/compliance")).toEqual(["upkeep"]);
    expect(featuresForPath("/stock/orders/1")).toEqual(["inventory"]);
    expect(featuresForPath("/plan/variance")).toEqual(["sales"]);
    expect(featuresForPath("/brand/kit")).toEqual(["brand"]);
  });

  it("keeps vendors and items open for either stock feature", () => {
    expect(pathAllowed("/stock/vendors", toSet(["inventory"]))).toBe(true);
    expect(pathAllowed("/stock/items/1", toSet(["vendors"]))).toBe(true);
    expect(pathAllowed("/stock/items", toSet(["checklists"]))).toBe(false);
  });

  it("leaves always-on pages alone", () => {
    expect(featuresForPath("/")).toBeNull();
    expect(featuresForPath("/recipes/1")).toBeNull();
    expect(featuresForPath("/settings/features")).toBeNull();
    expect(featuresForPath("/playbooks")).toBeNull();
    expect(pathAllowed("/recipes", toSet([]))).toBe(true);
  });
});
