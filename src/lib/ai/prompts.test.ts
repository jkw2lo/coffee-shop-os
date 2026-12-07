import { describe, expect, it } from "vitest";
import { pulsePrompt, trendPrompt } from "./prompts";
import { readPulseReport, readTrendReport } from "./schemas";

describe("trendPrompt", () => {
  it("includes the shop, season, menu and pantry", () => {
    const p = trendPrompt({
      shopName: "Bean There",
      area: "Portland, OR",
      season: "winter",
      date: "2026-12-07",
      style: "",
      menu: ["Latte", "Mocha"],
      pantry: ["Oat milk"],
    });
    expect(p).toContain("Bean There, in Portland, OR");
    expect(p).toContain("it is winter");
    expect(p).toContain("Already on our menu: Latte, Mocha.");
    expect(p).toContain("We stock: Oat milk.");
    expect(p).not.toContain("Our style");
    expect(p).not.toMatch(/\n\n\n/);
  });
});

describe("pulsePrompt", () => {
  it("embeds the snapshot as JSON", () => {
    const p = pulsePrompt({ sales: { netSales: 1200 } });
    expect(p).toContain('"netSales": 1200');
    expect(p).toContain("Do not repeat those");
  });
});

describe("stored reports", () => {
  it("reads valid data and rejects junk", () => {
    expect(readTrendReport({ summary: "x", ideas: [] })).toEqual({ summary: "x", ideas: [] });
    expect(readTrendReport({ ideas: "nope" })).toBeNull();
    expect(readPulseReport({ headline: "ok", mood: "calm", findings: [] })?.mood).toBe("calm");
    expect(readPulseReport(null)).toBeNull();
  });
});
