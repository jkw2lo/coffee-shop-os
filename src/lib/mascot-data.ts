import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { getUpkeepAlerts } from "@/lib/equipment/queries";
import { getFeatures } from "@/lib/feature-settings";
import { loadStockRows } from "@/lib/inventory/data";
import { getOrderSchedule } from "@/lib/ordering/queries";
import { getChecklists, getRunSummaries } from "@/lib/playbook/queries";
import { checklistStatus, shopNow } from "@/core/playbook/time";
import { getMainLocation } from "@/lib/shop";
import { MASCOT_KEY, readMascot, type ShopPulse } from "@/core/mascot";

export async function getMascotSettings() {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, MASCOT_KEY) });
  return readMascot(row?.value);
}

/** A quick read of the shop right now, for the mascot's greeting. */
export async function getShopPulse(): Promise<ShopPulse> {
  const [loc, features] = await Promise.all([getMainLocation(), getFeatures()]);
  const now = shopNow(loc.timezone);
  const on = features.on;
  const [lists, runs, stock, schedule, upkeep] = await Promise.all([
    on.checklists ? getChecklists() : Promise.resolve([]),
    on.checklists ? getRunSummaries({ fromDate: now.date }) : Promise.resolve([]),
    on.inventory ? loadStockRows(loc.id) : Promise.resolve([]),
    on.inventory ? getOrderSchedule(loc.id, now) : Promise.resolve([]),
    on.upkeep ? getUpkeepAlerts(loc.id, now.date) : Promise.resolve({ tasks: [], issues: [], expiring: [] }),
  ]);
  const todays = lists.filter((c) => !c.archived && c.days.includes(now.weekday));
  const runOf = new Map(runs.filter((r) => r.date === now.date).map((r) => [r.checklistId, r]));
  const statuses = todays.map((c) => {
    const run = runOf.get(c.id);
    return checklistStatus(c, run ? { completed: run.completedAt !== null } : null, now.minutes);
  });
  return {
    hour: Math.floor(now.minutes / 60),
    checklistsTotal: todays.length,
    checklistsDone: statuses.filter((s) => s === "done").length,
    checklistsLate: statuses.filter((s) => s === "overdue").length,
    checklistsDue: statuses.filter((s) => s === "due" || s === "in_progress").length,
    lowStock: stock.filter((r) => r.tracked && (r.status === "low" || r.status === "out")).length,
    ordersDue: schedule.filter((r) => r.isToday && !r.openOrder).length,
    problems: upkeep.issues.length,
  };
}
