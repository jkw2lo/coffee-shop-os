import { Tr } from "@/components/tr";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { StockSetup } from "@/components/inventory/stock-setup";
import { Skeleton } from "@/components/ui";
import { loadStockRows, loadStorageAreas } from "@/lib/inventory/data";
import { getMainLocation } from "@/lib/shop";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Pars & storage areas" };

export default function StockSetupPage() {
  return (
    <>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/stock/inventory" className="hover:text-stone-800"><Tr text={"Inventory"} /></Link>
        <ChevronRight className="size-4" />
        <span><Tr text={"Pars & storage areas"} /></span>
      </nav>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Setup />
      </Suspense>
    </>
  );
}

async function Setup() {
  await connection();
  await requireCapability("manageStock");
  const loc = await getMainLocation();
  const [rows, areas] = await Promise.all([loadStockRows(loc.id), loadStorageAreas(loc.id)]);
  return <StockSetup rows={rows} areas={areas} />;
}
