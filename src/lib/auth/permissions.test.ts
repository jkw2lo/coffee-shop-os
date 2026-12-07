import { describe, expect, it } from "vitest";
import { capabilitiesFor } from "./permissions";

describe("capabilitiesFor", () => {
  it("lets the owner do everything", () => {
    expect(Object.values(capabilitiesFor("owner")).every(Boolean)).toBe(true);
  });

  it("hides costs and editing from staff", () => {
    const staff = capabilitiesFor("staff");
    expect(staff.seeCosts).toBe(false);
    expect(staff.editRecipes).toBe(false);
    expect(staff.runChecklists).toBe(true);
    expect(staff.countInventory).toBe(true);
    expect(staff.sendOrders).toBe(false);
  });

  it("lets shift leads draft and receive but not send orders", () => {
    const lead = capabilitiesFor("lead");
    expect(lead.draftOrders).toBe(true);
    expect(lead.receiveOrders).toBe(true);
    expect(lead.sendOrders).toBe(false);
    expect(lead.seeCosts).toBe(false);
  });

  it("keeps bookkeepers to the money side", () => {
    const b = capabilitiesFor("bookkeeper");
    expect(b.seeCosts).toBe(true);
    expect(b.viewRecipes).toBe(false);
    expect(b.viewPlaybook).toBe(false);
    expect(b.manageStock).toBe(false);
  });

  it("keeps sales reports to owners, managers and the bookkeeper", () => {
    expect(capabilitiesFor("staff").viewReports).toBe(false);
    expect(capabilitiesFor("lead").viewReports).toBe(false);
    expect(capabilitiesFor("bookkeeper").importSales).toBe(true);
    expect(capabilitiesFor("bookkeeper").mapMenu).toBe(false);
  });

  it("keeps the team and settings with the owner", () => {
    expect(capabilitiesFor("manager").manageTeam).toBe(false);
    expect(capabilitiesFor("manager").manageSettings).toBe(false);
  });
});
