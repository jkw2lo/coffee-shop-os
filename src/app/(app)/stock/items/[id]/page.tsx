import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ItemDetailView } from "@/components/stock/item-detail";
import { Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getCustomUnits, getItem, getVendorOptions } from "@/lib/stock/queries";

export default function ItemPage({ params }: PageProps<"/stock/items/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48" />
        </div>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/stock/items/[id]">, "params">) {
  const { id } = await params;
  const [item, vendors, units, user] = await Promise.all([
    getItem(id),
    getVendorOptions(),
    getCustomUnits(),
    getCurrentUser(),
  ]);
  if (!item) notFound();
  return (
    <ItemDetailView
      item={item}
      vendors={vendors}
      customUnits={units}
      canManage={user.canManageStock}
      showCosts={user.canSeeCosts}
    />
  );
}
