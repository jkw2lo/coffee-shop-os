import { describe, expect, it } from "vitest";
import { stepState, summarize } from "./progress";

describe("stepState", () => {
  it("is done once learned, unless a sign-off is required", () => {
    expect(stepState({ requiresSignoff: false }, undefined)).toBe("todo");
    expect(stepState({ requiresSignoff: false }, { learnedAt: 1, signedOffAt: null })).toBe("done");
    expect(stepState({ requiresSignoff: true }, { learnedAt: 1, signedOffAt: null })).toBe("awaiting_signoff");
    expect(stepState({ requiresSignoff: true }, { learnedAt: 1, signedOffAt: 2 })).toBe("done");
  });

  it("counts a manager sign-off even without a learned mark", () => {
    expect(stepState({ requiresSignoff: true }, { learnedAt: null, signedOffAt: 2 })).toBe("done");
  });
});

describe("summarize", () => {
  it("is complete only when every step is done", () => {
    expect(summarize(["done", "done"])).toMatchObject({ done: 2, total: 2, complete: true });
    expect(summarize(["done", "awaiting_signoff", "todo"])).toMatchObject({ done: 1, awaiting: 1, complete: false });
    expect(summarize([]).complete).toBe(false);
  });
});
