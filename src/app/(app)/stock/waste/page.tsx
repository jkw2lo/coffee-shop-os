import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { WasteLog, type WasteOption } from "@/components/inventory/waste-log";
import { Skeleton } from "@/components/ui";
import { loadStockRows } from "@/lib/inventory/data";
import { getWaste } from "@/lib/inventory/queries";
import { addDays, shopNow, weekdayOf } from "@/core/playbook/time";
import { getRecipeOptions } from "@/lib/recipes/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { compatibleUnits } from "@/core/units";

export const metadata: Metadata = { title: "Waste" };

export default function WastePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Waste />
    </Suspense>
  );
}

async function Waste() {
  const t = await getT();
  await connection();
  const loc = await getMainLocation();
  const today = shopNow(loc.timezone).date;
  // Weeks start on Monday.
  const order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const weekStart = addDays(today, -order.indexOf(weekdayOf(today)));
  const [rows, recipes, entries, user] = await Promise.all([
    loadStockRows(loc.id),
    getRecipeOptions(),
    getWaste(loc.id, addDays(today, -29)),
    getCurrentUser(),
  ]);

  const options: WasteOption[] = [
    ...rows
      .filter((r) => r.category !== "retail")
      .map((r) => ({
        value: `item:${r.itemId}`,
        label: r.name,
        group: (r.category === "packaging" ? "Packaging" : "Ingredients") as WasteOption["group"],
        units: [
          ...new Set([
            r.countUnit,
            r.unit,
            ...compatibleUnits(r.unit).filter((u) => u !== r.unit),
          ]),
        ],
      })),
    ...recipes
      .filter((r) => r.type !== "batch")
      .map((r) => ({
        value: `recipe:${r.id}`,
        label: r.name,
        group: "Recipes" as const,
        units: ["serving"],
      })),
    ...recipes
      .filter((r) => r.type === "batch")
      .map((r) => ({
        value: `recipe:${r.id}`,
        label: `${r.name} (${t("batch")})`,
        group: "Recipes" as const,
        units: ["batch"],
      })),
  ];

  return (
    <WasteLog
      options={options}
      entries={entries}
      weekStart={weekStart}
      canDelete={user.can.deleteWaste}
      canLog={user.can.logWaste}
      showCosts={user.canSeeCosts}
    />
  );
}
