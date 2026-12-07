import { describe, expect, it } from "vitest";
import { hashSecret, verifySecret } from "./secrets";

describe("hashSecret / verifySecret", () => {
  it("verifies the right secret and rejects the wrong one", async () => {
    const hash = await hashSecret("4821");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(await verifySecret("4821", hash)).toBe(true);
    expect(await verifySecret("4822", hash)).toBe(false);
  });

  it("salts each hash", async () => {
    expect(await hashSecret("same")).not.toBe(await hashSecret("same"));
  });

  it("rejects missing or malformed hashes", async () => {
    expect(await verifySecret("x", null)).toBe(false);
    expect(await verifySecret("x", "plain")).toBe(false);
  });
});
