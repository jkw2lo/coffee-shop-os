import { describe, expect, it } from "vitest";
import { formatTimer, parseTimerInput, suggestTimer } from "./timer";

describe("suggestTimer", () => {
  it("finds waits in step text", () => {
    expect(suggestTimer("Add the lavender and steep 15 minutes.")).toBe(900);
    expect(suggestTimer("Let it sit 2–3 min before wiping")).toBe(180);
    expect(suggestTimer("Rinse for 30 seconds")).toBe(30);
    expect(suggestTimer("Soak the parts for 1 hour")).toBe(3600);
    expect(suggestTimer("浸泡 15 分钟")).toBe(900);
  });
  it("ignores things that aren't waits", () => {
    expect(suggestTimer("Use 2 shots and 12 oz milk")).toBeNull();
    expect(suggestTimer("Steam to 140–150°F")).toBeNull();
    expect(suggestTimer("Wait 2 seconds")).toBeNull();
  });
});

describe("formatTimer", () => {
  it("formats minutes and hours", () => {
    expect(formatTimer(90)).toBe("1:30");
    expect(formatTimer(5)).toBe("0:05");
    expect(formatTimer(3725)).toBe("1:02:05");
  });
});

describe("parseTimerInput", () => {
  it("reads clock times and plain numbers", () => {
    expect(parseTimerInput("1:30")).toBe(90);
    expect(parseTimerInput("15")).toBe(900);
    expect(parseTimerInput("45s")).toBe(45);
    expect(parseTimerInput("1:00:00")).toBe(3600);
    expect(parseTimerInput("soon")).toBeNull();
    expect(parseTimerInput("")).toBeNull();
  });
});
