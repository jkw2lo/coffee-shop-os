import { Suspense } from "react";
import { ActiveStockTabs, StaticStockTabs } from "@/components/stock/stock-tabs";

export default function StockLayout({ children }: LayoutProps<"/stock">) {
  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          Stock
        </h1>
        <p className="mt-1 text-stone-600">
          What you buy, who you buy it from, and what it costs.
        </p>
      </div>
      <Suspense fallback={<StaticStockTabs />}>
        <ActiveStockTabs />
      </Suspense>
      {children}
    </>
  );
}
