import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  complianceItems,
  equipment,
  maintenanceLogs,
  maintenanceTasks,
  sops,
  type ComplianceKind,
  type EquipmentKind,
  type MaintenanceLogKind,
} from "@/db/schema";
import { expiryStatus, maintenanceDue, type DueStatus, type ExpiryStatus } from "@/core/equipment/due";

export type TaskRow = {
  id: string;
  equipmentId: string;
  title: string;
  intervalDays: number;
  lastDoneDate: string | null;
  sopId: string | null;
  sopTitle: string | null;
  notes: string;
  dueDate: string;
  daysLeft: number;
  status: DueStatus;
};

export type LogRow = {
  id: string;
  kind: MaintenanceLogKind;
  date: string;
  description: string;
  cost: number | null;
  resolved: boolean;
  resolvedNote: string;
  recordedBy: string;
  taskTitle: string | null;
};

export type EquipmentFields = {
  name: string;
  kind: EquipmentKind;
  make: string;
  model: string;
  serialNumber: string;
  purchaseDate: string | null;
  warrantyUntil: string | null;
  serviceName: string;
  servicePhone: string;
  serviceEmail: string;
  manualUrl: string;
  notes: string;
};

export type EquipmentSummary = EquipmentFields & {
  id: string;
  archived: boolean;
  warranty: { status: ExpiryStatus; daysLeft: number | null };
  nextTask: TaskRow | null;
  openIssues: number;
};

export type EquipmentDetail = EquipmentSummary & { tasks: TaskRow[]; logs: LogRow[] };

const order: Record<DueStatus, number> = { overdue: 0, due: 1, soon: 2, ok: 3 };

async function loadTasks(equipmentIds: string[], today: string): Promise<TaskRow[]> {
  if (!equipmentIds.length) return [];
  const rows = await db
    .select({
      id: maintenanceTasks.id,
      equipmentId: maintenanceTasks.equipmentId,
      title: maintenanceTasks.title,
      intervalDays: maintenanceTasks.intervalDays,
      lastDoneDate: maintenanceTasks.lastDoneDate,
      sopId: maintenanceTasks.sopId,
      sopTitle: sops.title,
      notes: maintenanceTasks.notes,
    })
    .from(maintenanceTasks)
    .leftJoin(sops, eq(sops.id, maintenanceTasks.sopId))
    .where(inArray(maintenanceTasks.equipmentId, equipmentIds));
  return rows
    .map((t) => ({ ...t, ...maintenanceDue(t.lastDoneDate, t.intervalDays, today) }))
    .sort((a, b) => order[a.status] - order[b.status] || a.daysLeft - b.daysLeft);
}

function toFields(e: typeof equipment.$inferSelect): EquipmentFields {
  return {
    name: e.name,
    kind: e.kind,
    make: e.make,
    model: e.model,
    serialNumber: e.serialNumber,
    purchaseDate: e.purchaseDate,
    warrantyUntil: e.warrantyUntil,
    serviceName: e.serviceName,
    servicePhone: e.servicePhone,
    serviceEmail: e.serviceEmail,
    manualUrl: e.manualUrl,
    notes: e.notes,
  };
}

export async function getEquipmentList(locationId: string, today: string): Promise<EquipmentSummary[]> {
  const rows = await db
    .select()
    .from(equipment)
    .where(eq(equipment.locationId, locationId))
    .orderBy(asc(equipment.name));
  const ids = rows.map((r) => r.id);
  const [tasks, issues] = await Promise.all([
    loadTasks(ids, today),
    ids.length
      ? db
          .select({ equipmentId: maintenanceLogs.equipmentId })
          .from(maintenanceLogs)
          .where(
            and(
              inArray(maintenanceLogs.equipmentId, ids),
              eq(maintenanceLogs.kind, "issue"),
              eq(maintenanceLogs.resolved, false),
            ),
          )
      : Promise.resolve([]),
  ]);
  return rows.map((e) => ({
    id: e.id,
    archived: e.archived,
    ...toFields(e),
    warranty: expiryStatus(e.warrantyUntil, today),
    nextTask: tasks.find((t) => t.equipmentId === e.id) ?? null,
    openIssues: issues.filter((i) => i.equipmentId === e.id).length,
  }));
}

export async function getEquipmentDetail(id: string, today: string): Promise<EquipmentDetail | null> {
  const e = await db.query.equipment.findFirst({ where: eq(equipment.id, id) });
  if (!e) return null;
  const [tasks, logs] = await Promise.all([
    loadTasks([id], today),
    db
      .select({
        id: maintenanceLogs.id,
        kind: maintenanceLogs.kind,
        date: maintenanceLogs.date,
        description: maintenanceLogs.description,
        cost: maintenanceLogs.cost,
        resolved: maintenanceLogs.resolved,
        resolvedNote: maintenanceLogs.resolvedNote,
        recordedBy: maintenanceLogs.recordedBy,
        taskTitle: maintenanceTasks.title,
      })
      .from(maintenanceLogs)
      .leftJoin(maintenanceTasks, eq(maintenanceTasks.id, maintenanceLogs.taskId))
      .where(eq(maintenanceLogs.equipmentId, id))
      .orderBy(desc(maintenanceLogs.date), desc(maintenanceLogs.createdAt))
      .limit(50),
  ]);
  return {
    id: e.id,
    archived: e.archived,
    ...toFields(e),
    warranty: expiryStatus(e.warrantyUntil, today),
    nextTask: tasks[0] ?? null,
    openIssues: logs.filter((l) => l.kind === "issue" && !l.resolved).length,
    tasks,
    logs,
  };
}

// ── Compliance ────────────────────────────────────────────────────────────

export type ComplianceRow = {
  id: string;
  name: string;
  kind: ComplianceKind;
  holder: string;
  reference: string;
  issuedDate: string | null;
  expiresDate: string | null;
  documentUrl: string;
  notes: string;
  archived: boolean;
  status: ExpiryStatus;
  daysLeft: number | null;
};

export async function getComplianceList(locationId: string, today: string): Promise<ComplianceRow[]> {
  const rows = await db
    .select()
    .from(complianceItems)
    .where(eq(complianceItems.locationId, locationId));
  const rank: Record<ExpiryStatus, number> = { expired: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
  return rows
    .map((r) => ({
      id: r.id,
      name: r.name,
      kind: r.kind,
      holder: r.holder,
      reference: r.reference,
      issuedDate: r.issuedDate,
      expiresDate: r.expiresDate,
      documentUrl: r.documentUrl,
      notes: r.notes,
      archived: r.archived,
      ...expiryStatus(r.expiresDate, today),
    }))
    .sort(
      (a, b) =>
        rank[a.status] - rank[b.status] ||
        (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) ||
        a.name.localeCompare(b.name),
    );
}

// ── Today ─────────────────────────────────────────────────────────────────

export type UpkeepAlerts = {
  tasks: (TaskRow & { equipmentName: string })[];
  issues: { id: string; equipmentId: string; equipmentName: string; description: string; date: string }[];
  expiring: ComplianceRow[];
};

/** Maintenance due within a week, unresolved problems, and expiries within 30 days. */
export async function getUpkeepAlerts(locationId: string, today: string): Promise<UpkeepAlerts> {
  const [list, compliance] = await Promise.all([
    getEquipmentList(locationId, today),
    getComplianceList(locationId, today),
  ]);
  const active = list.filter((e) => !e.archived);
  const names = new Map(active.map((e) => [e.id, e.name]));
  const [tasks, issues] = await Promise.all([
    loadTasks(active.map((e) => e.id), today),
    active.length
      ? db
          .select()
          .from(maintenanceLogs)
          .where(
            and(
              inArray(maintenanceLogs.equipmentId, active.map((e) => e.id)),
              eq(maintenanceLogs.kind, "issue"),
              eq(maintenanceLogs.resolved, false),
            ),
          )
          .orderBy(desc(maintenanceLogs.createdAt))
      : Promise.resolve([]),
  ]);
  return {
    tasks: tasks
      .filter((t) => t.status !== "ok")
      .map((t) => ({ ...t, equipmentName: names.get(t.equipmentId) ?? "" })),
    issues: issues.map((i) => ({
      id: i.id,
      equipmentId: i.equipmentId,
      equipmentName: names.get(i.equipmentId) ?? "",
      description: i.description,
      date: i.date,
    })),
    expiring: compliance.filter((c) => !c.archived && (c.status === "expired" || c.status === "urgent")),
  };
}
