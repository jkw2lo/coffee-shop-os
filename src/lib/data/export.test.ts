import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatCell, toCsv } from "@/core/data/csv";
import { crc32, makeZip } from "./zip";

const opts = { timeZone: "America/New_York", yes: "yes", no: "no" };

describe("toCsv", () => {
  it("quotes, formats types, and starts with a byte-order mark", () => {
    const csv = toCsv(
      [
        { key: "name", label: "Name", header: "Name" },
        { key: "price", label: "Price", header: "价格", type: "money" },
        { key: "ratio", label: "Cost %", header: "Cost %", type: "percent" },
        { key: "ok", label: "OK", header: "OK", type: "bool" },
      ],
      [
        { name: 'Latte, "large"', price: 5, ratio: 0.2346, ok: true },
        { name: "=SUM(A1)", price: null, ratio: null, ok: false },
      ],
      opts,
    );
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.slice(1).split("\r\n")).toEqual([
      "Name,价格,Cost %,OK",
      '"Latte, ""large""",5.00,23.5,yes',
      "'=SUM(A1),,,no",
      "",
    ]);
  });

  it("shows times in the shop's timezone", () => {
    expect(formatCell(Date.UTC(2026, 0, 2, 15, 30), "datetime", opts)).toBe("2026-01-02 10:30");
  });
});

describe("makeZip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("hello")).toString(16)).toBe("3610a686");
  });

  it("writes a zip that standard tools can read", () => {
    const enc = new TextEncoder();
    const zip = makeZip([
      { name: "a.csv", data: enc.encode("x,y\n1,2\n") },
      { name: "数据/b.json", data: enc.encode('{"ok":true}') },
    ]);
    const dir = mkdtempSync(path.join(tmpdir(), "zip-"));
    const file = path.join(dir, "t.zip");
    writeFileSync(file, zip);
    const out = execFileSync("python3", ["-I", "-c", "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.testzip()); print(z.read('数据/b.json').decode())", file]).toString();
    expect(out.trim().split("\n")).toEqual(["None", '{"ok":true}']);
  });
});
