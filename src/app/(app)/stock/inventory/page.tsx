import { GuideTip } from "@/components/guide-tip/guide-tip";
import { ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { StartCountButton } from "@/components/inventory/start-count-button";
import { StockTable } from "@/components/inventory/stock-table";
import { Badge, Card, LinkButton, Skeleton } from "@/components/ui";
import { loadStockRows, loadStorageAreas } from "@/lib/inventory/data";
import { getCounts, getOpenCount } from "@/lib/inventory/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Inventory />
    </Suspense>
  );
}

async function Inventory() {
  await connection();
  const loc = await getMainLocation();
  const [rows, areas, open, counts, user] = await Promise.all([
    loadStockRows(loc.id),
    loadStorageAreas(loc.id),
    getOpenCount(loc.id),
    getCounts(loc.id, 8),
    getCurrentUser(),
  ]);
  const tracked = rows.filter((r) => r.tracked).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600">{areas.length > 0 ? <Tr text={"{tracked} items tracked across {areas} storage areas."} vars={{ tracked, areas: areas.length }} /> : <Tr text={"{tracked} items tracked."} vars={{ tracked }} />} <InfoTip id="stock.inventory" />
        </p>
        <div className="flex gap-2">
          {user.canManageStock && (
            <LinkButton href="/stock/inventory/setup">
              <Settings2 className="size-4" />{" "}<Tr text={"Pars & areas"} /></LinkButton>
          )}
          {user.can.countInventory && (
            <span data-tour="start-count" className="inline-flex">
              <StartCountButton resume={!!open} />
            </span>
          )}
        </div>
      </div>

      <StockTable rows={rows} areas={areas} />

      <Card className="mt-8 max-w-2xl overflow-hidden">
        <h2 className="border-b border-stone-100 px-4 py-3 font-semibold text-stone-900"><Tr text={"Counts"} /></h2>
        {counts.length === 0 ? (
          <p className="px-4 py-4 text-sm text-stone-500"><Tr text={"No counts yet. Start one to set your on-hand quantities."} /></p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {counts.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/stock/inventory/counts/${c.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-stone-50"
                >
                  <span className="font-medium text-stone-800"><ShopDate date={c.date} year /></span>
                  <span className="flex items-center gap-2 text-stone-500"><Tr text={"{lineCount} items"} vars={{ lineCount: c.lineCount }} />{c.completedAt ? (
                      <span><Tr text={"· by {completedBy}"} vars={{ completedBy: c.completedBy }} /></span>
                    ) : (
                      <Badge tone="amber"><Tr text={"In progress"} /></Badge>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <GuideTip id="inventory" />
    </>
  );
}
