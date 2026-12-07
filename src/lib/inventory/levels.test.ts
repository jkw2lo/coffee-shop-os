import { describe, expect, it } from "vitest";
import { estimateOnHand, stockStatus, suggestPacks } from "./levels";

describe("estimateOnHand", () => {
  it("adds deliveries and subtracts waste after the last count", () => {
    const r = estimateOnHand({
      lastCount: { baseQty: 1000, at: 100 },
      receipts: [
        { baseQty: 500, at: 50 }, // before the count: ignored
        { baseQty: 2000, at: 150 },
      ],
      waste: [{ baseQty: 300, at: 200 }],
    });
    expect(r.baseQty).toBe(2700);
    expect(r.receivedSince).toBe(2000);
    expect(r.wastedSince).toBe(300);
  });

  it("is unknown before the first count and never negative", () => {
    expect(estimateOnHand({ lastCount: null, receipts: [], waste: [] }).baseQty).toBeNull();
    expect(
      estimateOnHand({
        lastCount: { baseQty: 100, at: 1 },
        receipts: [],
        waste: [{ baseQty: 500, at: 2 }],
      }).baseQty,
    ).toBe(0);
  });
});

describe("stockStatus", () => {
  it("classifies stock against par", () => {
    expect(stockStatus(null, 10)).toBe("uncounted");
    expect(stockStatus(0, 10)).toBe("out");
    expect(stockStatus(5, 10)).toBe("low");
    expect(stockStatus(10, 10)).toBe("ok");
    expect(stockStatus(5, null)).toBe("no_par");
  });
});

describe("suggestPacks", () => {
  it("orders enough whole packs to reach par", () => {
    expect(suggestPacks({ parBase: 10000, onHandBase: 3000, packBaseQty: 4000 })).toBe(2);
    expect(suggestPacks({ parBase: 10000, onHandBase: 2000, packBaseQty: 4000 })).toBe(2);
    expect(suggestPacks({ parBase: 10000, onHandBase: 1999, packBaseQty: 4000 })).toBe(3);
  });

  it("orders nothing at or above par, or without a par", () => {
    expect(suggestPacks({ parBase: 10, onHandBase: 10, packBaseQty: 4 })).toBe(0);
    expect(suggestPacks({ parBase: 10, onHandBase: 15, packBaseQty: 4 })).toBe(0);
    expect(suggestPacks({ parBase: null, onHandBase: 0, packBaseQty: 4 })).toBe(0);
  });

  it("treats an uncounted item as empty", () => {
    expect(suggestPacks({ parBase: 10, onHandBase: null, packBaseQty: 4 })).toBe(3);
  });

  it("ignores floating point noise", () => {
    expect(suggestPacks({ parBase: 0.3, onHandBase: 0.1, packBaseQty: 0.2 })).toBe(1);
  });
});
