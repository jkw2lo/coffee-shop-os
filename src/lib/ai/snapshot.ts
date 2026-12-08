import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { aiReports, wasteEntries } from "@/db/schema";
import { getUpkeepAlerts } from "@/lib/equipment/queries";
import { loadStockRows } from "@/lib/inventory/data";
import { getLiveMenuRecipes, getMenus } from "@/lib/menus/queries";
import { hemisphereFor, seasonOf } from "@/core/menus/seasons";
import { getChecklists, getRunSummaries } from "@/lib/playbook/queries";
import { getAllRecipeCosts } from "@/lib/recipes/costs";
import { getRecipeList } from "@/lib/recipes/queries";
import { getCompletedCounts, getSalesReport, getVarianceReport } from "@/lib/reports/queries";
import { getMainLocation } from "@/lib/shop";
import { addDays, LONG_SHIFT_HOURS, nowMs, shopDate, workedMinutes } from "@/core/timeclock/hours";
import { getShiftsBetween } from "@/lib/timeclock/queries";
import { readPulseReport } from "./schemas";
import type { TrendContext } from "./prompts";

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const pct = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 100));

/** What the trend scan needs to know about the shop. */
export async function trendContext(area: string, style: string, locale?: string): Promise<TrendContext> {
  const shop = await getMainLocation();
  const [recipes, stock] = await Promise.all([getRecipeList(), loadStockRows(shop.id)]);
  const today = shopDate(nowMs(), shop.timezone);
  return {
    shopName: shop.name,
    area,
    style,
    date: today,
    season: seasonOf(today, hemisphereFor(shop.timezone)),
    menu: recipes.filter((r) => r.status === "active" && r.type !== "batch").map((r) => r.name).slice(0, 80),
    pantry: stock.filter((s) => s.category === "ingredient").map((s) => s.name).slice(0, 80),
    locale,
  };
}

/**
 * A compact, name-free picture of the last four weeks, for the pulse check.
 * Every number comes from the shop's own records.
 */
export async function shopSnapshot() {
  const shop = await getMainLocation();
  const now = nowMs();
  const today = shopDate(now, shop.timezone);
  const from = addDays(today, -27);
  const prevFrom = addDays(today, -55);
  const prevTo = addDays(today, -28);

  const [sales, prevSales, recipes, costs, stock, waste, lists, runs, shifts, upkeep, counts, menus, live, lastPulse] =
    await Promise.all([
      getSalesReport(shop.id, shop.timezone, from, today),
      getSalesReport(shop.id, shop.timezone, prevFrom, prevTo),
      getRecipeList(),
      getAllRecipeCosts(),
      loadStockRows(shop.id),
      db
        .select({ value: wasteEntries.value, reason: wasteEntries.reason, date: wasteEntries.date })
        .from(wasteEntries)
        .where(and(eq(wasteEntries.locationId, shop.id), gte(wasteEntries.date, from))),
      getChecklists(),
      getRunSummaries({ fromDate: addDays(today, -13) }),
      getShiftsBetween(now - 14 * 86_400_000, now),
      getUpkeepAlerts(shop.id, today),
      getCompletedCounts(shop.id),
      getMenus(today),
      getLiveMenuRecipes(today),
      db.query.aiReports.findFirst({ where: eq(aiReports.kind, "pulse"), orderBy: desc(aiReports.createdAt) }),
    ]);

  const variance = counts.length >= 2 ? await getVarianceReport(shop.id, counts[1], counts[0]) : null;
  const byName = new Map(recipes.map((r) => [r.id, r]));

  const margins = recipes
    .filter((r) => r.status === "active" && r.type !== "batch")
    .map((r) => {
      const v = costs[r.id]?.variants.find((x) => x.price !== null);
      return v ? { name: r.name, price: v.price, costPerServing: round(v.costPerServing), marginPct: pct(v.margin) } : null;
    })
    .filter((x) => x !== null);

  const wasteByReason: Record<string, { entries: number; value: number }> = {};
  for (const w of waste) {
    const b = (wasteByReason[w.reason] ??= { entries: 0, value: 0 });
    b.entries++;
    b.value = round(b.value + (w.value ?? 0));
  }

  const checklistStats = lists
    .filter((c) => !c.archived)
    .map((c) => {
      const mine = runs.filter((r) => r.checklistId === c.id);
      return {
        checklist: c.name,
        scheduledDays: c.days.length,
        runsStarted: mine.length,
        runsCompleted: mine.filter((r) => r.completedAt !== null).length,
        outOfRange: mine.flatMap((r) => r.outOfRange.map((o) => `${o.label}: ${o.value ?? "?"}${o.unit}`)).slice(0, 6),
      };
    });

  const closed = shifts.filter((s) => s.clockOut !== null);
  const hours = closed.map((s) => workedMinutes(s, now) / 60);

  const pulseBefore = lastPulse ? readPulseReport(lastPulse.data) : null;

  return {
    shop: { today, timezone: shop.timezone, season: seasonOf(today, hemisphereFor(shop.timezone)) },
    sales: {
      last28Days: {
        netSales: round(sales.netSales),
        units: sales.unitsSold,
        foodCostPct: sales.matchedNetSales ? pct(sales.theoreticalCost / sales.matchedNetSales) : null,
        unmatchedNetSales: round(sales.unmatchedNetSales),
        purchases: round(sales.purchases),
        wasteValue: round(sales.wasteValue),
        daysWithNoSales: sales.daily.filter((d) => d.units === 0).length,
      },
      previous28Days: { netSales: round(prevSales.netSales), units: prevSales.unitsSold },
      topItems: sales.top.slice(0, 10).map((t) => ({ name: t.name, units: t.units, netSales: round(t.netSales), cost: t.cost === null ? null : round(t.cost) })),
    },
    menu: {
      activeRecipes: recipes.filter((r) => r.status === "active").length,
      drafts: recipes.filter((r) => r.status === "draft").length,
      withoutPrice: recipes.filter((r) => r.status === "active" && r.type !== "batch" && !margins.some((m) => m.name === r.name)).map((r) => r.name).slice(0, 10),
      lowestMargins: [...margins].sort((a, b) => (a.marginPct ?? 100) - (b.marginPct ?? 100)).slice(0, 6),
      menusLiveToday: menus.filter((m) => m.status === "live").map((m) => ({ name: m.name, season: m.season, items: m.itemCount })),
      soldOutNow: [...live].filter(([, v]) => !v.available).map(([id]) => byName.get(id)?.name ?? "").filter(Boolean),
    },
    stock: {
      trackedItems: stock.filter((s) => s.tracked).length,
      out: stock.filter((s) => s.tracked && s.status === "out").map((s) => s.name),
      low: stock.filter((s) => s.tracked && s.status === "low").map((s) => s.name),
      neverCounted: stock.filter((s) => s.tracked && s.status === "uncounted").length,
      noParLevel: stock.filter((s) => s.tracked && s.status === "no_par").length,
      lastCountDate: counts[0]?.date ?? null,
      varianceBetweenLastTwoCounts: variance
        ? {
            from: variance.start.date,
            to: variance.end.date,
            totalLoss: round(variance.totalLoss),
            totalGain: round(variance.totalGain),
            biggest: [...variance.rows]
              .filter((r) => r.value !== null)
              .sort((a, b) => Math.abs(b.value!) - Math.abs(a.value!))
              .slice(0, 6)
              .map((r) => ({ item: r.name, expected: round(r.expected), actual: round(r.actual), unit: r.countUnit, value: round(r.value!) })),
          }
        : null,
    },
    waste: { last28Days: wasteByReason },
    checklists: { last14Days: checklistStats },
    team: {
      last14Days: {
        shifts: closed.length,
        totalHours: round(hours.reduce((a, b) => a + b, 0), 1),
        longestShiftHours: hours.length ? round(Math.max(...hours), 1) : null,
        shiftsOver10Hours: hours.filter((h) => h > 10).length,
        stillClockedIn: shifts.filter((s) => s.clockOut === null).length,
        openOver14Hours: shifts.filter((s) => s.clockOut === null && workedMinutes(s, now) > LONG_SHIFT_HOURS * 60).length,
        editedByManager: shifts.filter((s) => s.editedBy).length,
      },
    },
    equipment: {
      openProblems: upkeep.issues.map((i) => `${i.equipmentName}: ${i.description}`).slice(0, 6),
      maintenanceDueThisWeek: upkeep.tasks.length,
      certificatesExpiringIn30Days: upkeep.expiring.length,
    },
    lastPulseCheck: pulseBefore && lastPulse ? { date: shopDate(lastPulse.createdAt.getTime(), shop.timezone), headline: pulseBefore.headline } : null,
  };
}

export type ShopSnapshot = Awaited<ReturnType<typeof shopSnapshot>>;
