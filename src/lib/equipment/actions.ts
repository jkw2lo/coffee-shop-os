"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  COMPLIANCE_KINDS,
  complianceItems,
  EQUIPMENT_KINDS,
  equipment,
  maintenanceLogs,
  maintenanceTasks,
} from "@/db/schema";
import { shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a full date")
  .nullable();
const text = (max: number) => z.string().trim().max(max);
const NO_MANAGE = { ok: false as const, error: "Only a manager can change equipment." };

async function today() {
  const loc = await getMainLocation();
  return { loc, today: shopNow(loc.timezone).date };
}

// ── Equipment ─────────────────────────────────────────────────────────────

const equipmentSchema = z.object({
  id: z.uuid().optional(),
  name: text(120).min(1, "Name the equipment"),
  kind: z.enum(EQUIPMENT_KINDS),
  make: text(80),
  model: text(80),
  serialNumber: text(80),
  purchaseDate: date,
  warrantyUntil: date,
  serviceName: text(120),
  servicePhone: text(40),
  serviceEmail: z.union([z.literal(""), z.email("That email doesn't look right").max(200)]),
  manualUrl: z.union([z.literal(""), z.url("Use a full link, e.g. https://…").max(500)]),
  notes: text(2000),
});

export async function saveEquipment(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  const parsed = equipmentSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { id, ...fields } = parsed.data;
  const { loc } = await today();
  if (id) {
    const updated = await db
      .update(equipment)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(equipment.id, id))
      .returning({ id: equipment.id });
    if (!updated.length) return { ok: false, error: "That equipment no longer exists." };
    refresh();
    return { ok: true, data: { id } };
  }
  const [row] = await db
    .insert(equipment)
    .values({ ...fields, locationId: loc.id })
    .returning({ id: equipment.id });
  refresh();
  return { ok: true, data: { id: row.id } };
}

export async function setEquipmentArchived(id: string, archived: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  await db.update(equipment).set({ archived, updatedAt: new Date() }).where(eq(equipment.id, id));
  refresh();
  return { ok: true, data: null };
}

// ── Maintenance tasks ─────────────────────────────────────────────────────

const taskSchema = z.object({
  id: z.uuid().optional(),
  equipmentId: z.uuid(),
  title: text(160).min(1, "Describe the task"),
  intervalDays: z.number().int().min(1, "At least every day").max(3650),
  lastDoneDate: date,
  sopId: z.uuid().nullable(),
  notes: text(1000),
});

export async function saveTask(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  const parsed = taskSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the task." };
  const { id, ...fields } = parsed.data;
  if (id) await db.update(maintenanceTasks).set(fields).where(eq(maintenanceTasks.id, id));
  else await db.insert(maintenanceTasks).values(fields);
  refresh();
  return { ok: true, data: null };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  await db.delete(maintenanceTasks).where(eq(maintenanceTasks.id, id));
  refresh();
  return { ok: true, data: null };
}

/** Marks a maintenance task done today and logs it. */
export async function completeTask(taskId: string, note: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.doMaintenance) return { ok: false, error: "You don't have permission to log maintenance." };
  const task = await db.query.maintenanceTasks.findFirst({ where: eq(maintenanceTasks.id, taskId) });
  if (!task) return { ok: false, error: "That task no longer exists." };
  const { today: date } = await today();
  await db.transaction(async (tx) => {
    await tx.update(maintenanceTasks).set({ lastDoneDate: date }).where(eq(maintenanceTasks.id, taskId));
    await tx.insert(maintenanceLogs).values({
      equipmentId: task.equipmentId,
      taskId,
      kind: "maintenance",
      date,
      description: note.trim().slice(0, 1000) || task.title,
      recordedBy: user.name,
    });
  });
  refresh();
  return { ok: true, data: null };
}

// ── Repairs and problems ──────────────────────────────────────────────────

const repairSchema = z.object({
  equipmentId: z.uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a full date"),
  description: text(1000).min(1, "Describe the repair"),
  cost: z.number().nonnegative().finite().nullable(),
});

export async function logRepair(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  const parsed = repairSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the repair." };
  await db.insert(maintenanceLogs).values({ ...parsed.data, kind: "repair", recordedBy: user.name });
  refresh();
  return { ok: true, data: null };
}

/** Anyone on shift can report that something's broken or acting up. */
export async function reportIssue(equipmentId: string, description: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.doMaintenance) return { ok: false, error: "You don't have permission to report problems." };
  const d = description.trim().slice(0, 1000);
  if (!d) return { ok: false, error: "Say what's wrong." };
  const { today: date } = await today();
  await db
    .insert(maintenanceLogs)
    .values({ equipmentId, kind: "issue", date, description: d, resolved: false, recordedBy: user.name });
  refresh();
  return { ok: true, data: null };
}

export async function resolveIssue(logId: string, note: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageEquipment) return NO_MANAGE;
  await db
    .update(maintenanceLogs)
    .set({ resolved: true, resolvedNote: note.trim().slice(0, 1000) || `Resolved by ${user.name}` })
    .where(and(eq(maintenanceLogs.id, logId), eq(maintenanceLogs.kind, "issue")));
  refresh();
  return { ok: true, data: null };
}

// ── Compliance ────────────────────────────────────────────────────────────

const complianceSchema = z.object({
  id: z.uuid().optional(),
  name: text(160).min(1, "Name it, e.g. Health permit"),
  kind: z.enum(COMPLIANCE_KINDS),
  holder: text(120),
  reference: text(120),
  issuedDate: date,
  expiresDate: date,
  documentUrl: z.union([z.literal(""), z.url("Use a full link, e.g. https://…").max(500)]),
  notes: text(2000),
});

export async function saveComplianceItem(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageCompliance) return { ok: false, error: "Only a manager can change compliance records." };
  const parsed = complianceSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { id, ...fields } = parsed.data;
  const { loc } = await today();
  if (id) {
    await db
      .update(complianceItems)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(complianceItems.id, id));
  } else {
    await db.insert(complianceItems).values({ ...fields, locationId: loc.id });
  }
  refresh();
  return { ok: true, data: null };
}

export async function setComplianceArchived(id: string, archived: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user.can.manageCompliance) return { ok: false, error: "Only a manager can change compliance records." };
  await db.update(complianceItems).set({ archived, updatedAt: new Date() }).where(eq(complianceItems.id, id));
  refresh();
  return { ok: true, data: null };
}
