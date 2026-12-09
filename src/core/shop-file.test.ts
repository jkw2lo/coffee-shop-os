import { describe, expect, it } from "vitest";
import { makeShopFile, readShopFile, SHOP_FILE_FORMAT, SHOP_FILE_VERSION } from "./shop-file";

const base = {
  exportedAt: "2026-12-08T10:00:00.000Z",
  exportedBy: { edition: "full" as const, appVersion: "1.0" },
  shop: { name: "Jen's", timezone: "Asia/Shanghai", currency: "CNY" },
  photos: ["0b9c3c1e-5a7e-4a4b-9b55-2f1a1d4c6e11.jpg"],
};

describe("shop file", () => {
  it("writes dates as milliseconds and leaves out secrets and sessions", () => {
    const file = makeShopFile({
      ...base,
      tables: {
        users: [{ id: "u1", name: "Jen", pinHash: "x", passwordHash: "y", pinLength: 4, createdAt: new Date("2026-12-01T00:00:00Z") }],
        sessions: [{ id: "s1" }],
        recipes: [{ id: "r1", name: "拿铁", allergens: ["Dairy"], prepMinutes: undefined }],
      },
    });
    expect(file.format).toBe(SHOP_FILE_FORMAT);
    expect(file.version).toBe(SHOP_FILE_VERSION);
    expect(file.tables.users).toEqual([{ id: "u1", name: "Jen", createdAt: Date.UTC(2026, 11, 1) }]);
    expect(file.tables.sessions).toBeUndefined();
    expect(file.tables.recipes[0]).toEqual({ id: "r1", name: "拿铁", allergens: ["Dairy"], prepMinutes: null });
  });

  it("leaves the AI helper's API key out of app settings", () => {
    const file = makeShopFile({
      ...base,
      tables: {
        app_settings: [
          { key: "ai", value: { apiKey: "sk-ant-secret", area: "Jing'an", paused: false } },
          { key: "setup.shopConfirmed", value: true },
        ],
      },
    });
    expect(file.tables.app_settings).toEqual([
      { key: "ai", value: { area: "Jing'an", paused: false } },
      { key: "setup.shopConfirmed", value: true },
    ]);
  });

  it("reads back what it wrote, through JSON", () => {
    const file = makeShopFile({ ...base, tables: { recipes: [{ id: "r1", name: "Latte" }] } });
    const back = readShopFile(JSON.parse(JSON.stringify(file)));
    expect(back).toEqual({ ok: true, file });
  });

  it("refuses other files and newer versions", () => {
    expect(readShopFile({ hello: 1 })).toEqual({ ok: false, error: "That isn't a Shop OS shop file." });
    const newer = { ...makeShopFile({ ...base, tables: {} }), version: SHOP_FILE_VERSION + 1 };
    expect(readShopFile(newer).ok).toBe(false);
    expect(readShopFile({ format: SHOP_FILE_FORMAT, version: 1 })).toEqual({ ok: false, error: "That shop file is damaged or incomplete." });
  });
});
