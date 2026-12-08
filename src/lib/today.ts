import { getUpkeepAlerts } from "@/lib/equipment/queries";
import { getFeatures } from "@/lib/feature-settings";
import { loadStockRows } from "@/lib/inventory/data";
import { getOrderSchedule } from "@/lib/ordering/queries";
import { getChecklists, getRunSummaries } from "@/lib/playbook/queries";
import { checklistStatus, shopNow } from "@/core/playbook/time";
import { getRecipeList } from "@/lib/recipes/queries";
import type { CurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { getPendingReads } from "@/lib/training/receipts";

/** Wording for each attention item, by id. */
export const ATTENTION_TEXT = {
  late: { one: "{n} checklist is late", many: "{n} checklists are late" },
  readings: { one: "{n} reading out of range", many: "{n} readings out of range" },
  problems: { one: "{n} equipment problem", many: "{n} equipment problems" },
  out: { one: "{n} item is out", many: "{n} items are out" },
  due: { one: "{n} checklist to do now", many: "{n} checklists to do now" },
  orders: { one: "{n} order to place today", many: "{n} orders to place today" },
  receive: { one: "{n} order to finish or receive", many: "{n} orders to finish or receive" },
  low: { one: "{n} item is low", many: "{n} items are low" },
  maintenance: { one: "{n} maintenance task due", many: "{n} maintenance tasks due" },
  renewals: { one: "{n} renewal coming up", many: "{n} renewals coming up" },
  reads: { one: "{n} change to read", many: "{n} changes to read" },
  drafts: { one: "{n} draft recipe to finish", many: "{n} draft recipes to finish" },
} as const;

export type AttentionItem = {
  id: string;
  /** English text with {n}, translated where it's shown. */
  one: string;
  many: string;
  n: number;
  href: string;
  tone: "red" | "amber" | "blue" | "neutral";
};

/** Everything on Today that needs someone, as counts with a link to each. */
export async function getTodayAttention(user: CurrentUser): Promise<AttentionItem[]> {
  const [loc, { on }] = await Promise.all([getMainLocation(), getFeatures()]);
  const now = shopNow(loc.timezone);
  const checklists = user.can.viewPlaybook && on.checklists;
  const upkeep = user.can.viewPlaybook && on.upkeep;
  const [lists, runs, reads, stock, schedule, alerts, recipes] = await Promise.all([
    checklists ? getChecklists() : Promise.resolve([]),
    checklists ? getRunSummaries({ fromDate: now.date }) : Promise.resolve([]),
    getPendingReads(user),
    on.inventory ? loadStockRows(loc.id) : Promise.resolve([]),
    on.inventory ? getOrderSchedule(loc.id, now) : Promise.resolve([]),
    upkeep ? getUpkeepAlerts(loc.id, now.date) : Promise.resolve({ tasks: [], issues: [], expiring: [] }),
    user.canEditRecipes ? getRecipeList() : Promise.resolve([]),
  ]);

  const runOf = new Map(runs.filter((r) => r.date === now.date).map((r) => [r.checklistId, r]));
  const statuses = lists
    .filter((c) => !c.archived && c.days.includes(now.weekday))
    .map((c) => {
      const run = runOf.get(c.id);
      return { status: checklistStatus(c, run ? { completed: run.completedAt !== null } : null, now.minutes), outOfRange: run?.outOfRange.length ?? 0 };
    });

  const items: AttentionItem[] = [
    { id: "late", ...ATTENTION_TEXT.late, n: statuses.filter((s) => s.status === "overdue").length, href: "#checklists", tone: "red" },
    { id: "readings", ...ATTENTION_TEXT.readings, n: statuses.reduce((a, s) => a + s.outOfRange, 0), href: "#checklists", tone: "red" },
    { id: "problems", ...ATTENTION_TEXT.problems, n: alerts.issues.length, href: "/playbook/equipment", tone: "red" },
    { id: "out", ...ATTENTION_TEXT.out, n: stock.filter((r) => r.tracked && r.status === "out").length, href: "/stock/inventory", tone: "red" },
    { id: "due", ...ATTENTION_TEXT.due, n: statuses.filter((s) => s.status === "due" || s.status === "in_progress").length, href: "#checklists", tone: "amber" },
    { id: "orders", ...ATTENTION_TEXT.orders, n: schedule.filter((r) => (r.isToday || r.missedToday) && !r.openOrder).length, href: "/stock/orders", tone: "amber" },
    { id: "receive", ...ATTENTION_TEXT.receive, n: schedule.filter((r) => r.openOrder).length, href: "/stock/orders", tone: "neutral" },
    { id: "low", ...ATTENTION_TEXT.low, n: stock.filter((r) => r.tracked && r.status === "low").length, href: "/stock/inventory", tone: "amber" },
    { id: "maintenance", ...ATTENTION_TEXT.maintenance, n: alerts.tasks.filter((x) => x.status === "overdue" || x.status === "due").length, href: "/playbook/equipment", tone: "amber" },
    { id: "renewals", ...ATTENTION_TEXT.renewals, n: alerts.expiring.length, href: "/playbook/compliance", tone: "neutral" },
    { id: "reads", ...ATTENTION_TEXT.reads, n: reads.length, href: "#reads", tone: "blue" },
    { id: "drafts", ...ATTENTION_TEXT.drafts, n: recipes.filter((r) => r.status === "draft").length, href: "/recipes", tone: "neutral" },
  ];
  return items.filter((i) => i.n > 0);
}
