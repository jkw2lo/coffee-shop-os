import type { ComplianceKind, EquipmentKind } from "@/db/schema";
import type { DueStatus, ExpiryStatus } from "./due";

export const EQUIPMENT_KIND_LABELS: Record<EquipmentKind, string> = {
  espresso: "Espresso machine",
  grinder: "Grinder",
  brewer: "Brewer",
  refrigeration: "Refrigeration",
  ice: "Ice machine",
  water: "Water filtration",
  oven: "Oven",
  dishwasher: "Dishwasher",
  other: "Other",
};

export const COMPLIANCE_KIND_LABELS: Record<ComplianceKind, string> = {
  license: "License",
  permit: "Permit",
  certificate: "Certificate",
  insurance: "Insurance",
  inspection: "Inspection",
  other: "Other",
};

export const DUE_TONE: Record<DueStatus, "red" | "amber" | "blue" | "green"> = {
  overdue: "red",
  due: "amber",
  soon: "blue",
  ok: "green",
};

export const EXPIRY_TONE: Record<ExpiryStatus, "red" | "amber" | "blue" | "green" | "neutral"> = {
  expired: "red",
  urgent: "amber",
  soon: "blue",
  ok: "green",
  none: "neutral",
};

export const EXPIRY_LABEL: Record<ExpiryStatus, string> = {
  expired: "Expired",
  urgent: "Renew now",
  soon: "Renew soon",
  ok: "Current",
  none: "No expiry",
};
