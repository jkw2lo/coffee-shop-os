import type { Role } from "@/db/schema";

/**
 * What each role can do, from the product spec. One table so the rules are
 * easy to read and change; pages, navigation and server actions all use it.
 */
const RULES = {
  viewRecipes: ["owner", "manager", "lead", "staff"],
  editRecipes: ["owner", "manager"],
  viewPlaybook: ["owner", "manager", "lead", "staff"],
  editPlaybook: ["owner", "manager"],
  runChecklists: ["owner", "manager", "lead", "staff"],
  reopenRuns: ["owner", "manager"],
  seeCosts: ["owner", "manager", "bookkeeper"],
  manageStock: ["owner", "manager"],
  countInventory: ["owner", "manager", "lead", "staff"],
  logWaste: ["owner", "manager", "lead", "staff"],
  deleteWaste: ["owner", "manager"],
  draftOrders: ["owner", "manager", "lead"],
  sendOrders: ["owner", "manager"],
  receiveOrders: ["owner", "manager", "lead"],
  viewReports: ["owner", "manager", "bookkeeper"],
  importSales: ["owner", "manager", "bookkeeper"],
  mapMenu: ["owner", "manager"],
  manageEquipment: ["owner", "manager"],
  doMaintenance: ["owner", "manager", "lead", "staff"],
  manageCompliance: ["owner", "manager"],
  manageTraining: ["owner", "manager"],
  manageBrand: ["owner", "manager"],
  manageTime: ["owner", "manager", "bookkeeper"],
  manageTeam: ["owner"],
  manageSettings: ["owner"],
} satisfies Record<string, Role[]>;

export type Capability = keyof typeof RULES;
export type Capabilities = Record<Capability, boolean>;

export function capabilitiesFor(role: Role): Capabilities {
  return Object.fromEntries(
    Object.entries(RULES).map(([cap, roles]) => [cap, (roles as Role[]).includes(role)]),
  ) as Capabilities;
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  lead: "Shift lead",
  staff: "Staff",
  bookkeeper: "Bookkeeper",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner: "Everything, including settings and the team.",
  manager: "Edits recipes and procedures, manages stock, places orders, sees costs.",
  lead: "Runs checklists and counts, drafts orders and receives deliveries.",
  staff: "Recipes, procedures, checklists, counts and the waste log.",
  bookkeeper: "Costs, vendors, orders and waste. No recipes or checklists.",
};

/** Roles that may sign in with email and password, not just a PIN. */
export const PASSWORD_ROLES: Role[] = ["owner", "manager", "bookkeeper"];
