import { describe, expect, it } from "vitest";
import { cleanFeatures, featuresForPath, FEATURE_IDS, GRADUAL_PATH, MODES, modeOf, nextSuggestion, pathAllowed, toSet } from "./features";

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

describe("nextSuggestion", () => {
  const day = 24 * 60 * 60 * 1000;
  const none = { checklists: 0, procedures: 0, training: 0, upkeep: 0, timeclock: 0, vendors: 0, inventory: 0, sales: 0, brand: 0 };
  const base = { enabled: [], skipped: [], lastUnlockAt: 0, snoozedUntil: null };

  it("suggests the first feature on the path, with progress toward its milestone", () => {
    const s = nextSuggestion(base, { ...none, checklists: 3 }, 2 * day);
    expect(s).toMatchObject({ feature: "checklists", current: 3, target: 5, ready: false, daysLeft: 12 });
  });

  it("is ready once the milestone is met, or after the fallback wait", () => {
    expect(nextSuggestion(base, { ...none, checklists: 9 }, day)).toMatchObject({ ready: true, current: 5 });
    expect(nextSuggestion(base, none, 15 * day)).toMatchObject({ ready: true, daysLeft: 0 });
  });

  it("moves past features that are on or skipped", () => {
    const s = nextSuggestion({ ...base, enabled: ["checklists"], skipped: ["procedures"] }, none, day);
    expect(s?.feature).toBe("training");
  });

  it("stays quiet while snoozed, and when the path is finished", () => {
    expect(nextSuggestion({ ...base, snoozedUntil: 10 * day }, { ...none, checklists: 5 }, 5 * day)).toBeNull();
    expect(nextSuggestion({ ...base, enabled: [...FEATURE_IDS] }, none, day)).toBeNull();
  });

  it("covers every feature exactly once", () => {
    expect([...GRADUAL_PATH].sort()).toEqual([...FEATURE_IDS].sort());
  });
});
