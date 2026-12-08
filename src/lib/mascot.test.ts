import { describe, expect, it } from "vitest";
import { mascotLine, readMascot } from "./mascot";

const calm = { hour: 10, checklistsDue: 0, checklistsLate: 0, checklistsDone: 0, checklistsTotal: 0, lowStock: 0, ordersDue: 0, problems: 0 };

describe("mascotLine", () => {
  it("worries about late checklists before anything else", () => {
    expect(mascotLine({ ...calm, checklistsLate: 2, ordersDue: 1 }, "Ana")).toMatchObject({ mood: "worried", vars: { n: 2 } });
  });
  it("cheers when every checklist is done", () => {
    expect(mascotLine({ ...calm, checklistsTotal: 3, checklistsDone: 3 }, "Ana").mood).toBe("cheer");
  });
  it("is sleepy early and late, and calm otherwise", () => {
    expect(mascotLine({ ...calm, hour: 5 }, "Ana").mood).toBe("sleepy");
    expect(mascotLine({ ...calm, hour: 22 }, "Ana").mood).toBe("sleepy");
    expect(mascotLine(calm, "Ana")).toMatchObject({ mood: "happy", text: "All calm here, {name}. Enjoy the shift!" });
  });
});

describe("readMascot", () => {
  it("fills gaps with defaults and rejects bad values", () => {
    expect(readMascot({ kind: "dragon", color: "red", name: "  " })).toMatchObject({ kind: "cup", name: "Bean", enabled: true });
    expect(readMascot({ kind: "cat", enabled: false })).toMatchObject({ kind: "cat", enabled: false });
    expect(readMascot({}).style).toBe("doodle");
    expect(readMascot({ style: "sticker" }).style).toBe("sticker");
    expect(readMascot({ style: "oil painting" }).style).toBe("doodle");
  });
});
