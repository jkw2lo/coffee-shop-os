import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { CustomUnitsCard } from "@/components/stock/custom-units-card";
import { ItemTable } from "@/components/stock/item-table";
import { LinkButton } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getCustomUnits, getItemList } from "@/lib/stock/queries";

export const metadata: Metadata = { title: "Items" };

export default async function ItemsPage() {
  const [items, units, user] = await Promise.all([
    getItemList(),
    getCustomUnits(),
    getCurrentUser(),
  ]);
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Ingredients, packaging and retail goods. Add a vendor price to cost the recipes that use them."} />{" "}<InfoTip id="stock.items" />
        </p>
        {user.canManageStock && (
          <LinkButton href="/stock/items/new" variant="primary" className="shrink-0">
            <Plus className="size-4" />{" "}<Tr text={"New item"} /></LinkButton>
        )}
      </div>
      <ItemTable items={items} showCosts={user.canSeeCosts} />
      <div className="mt-10 max-w-2xl">
        <CustomUnitsCard units={units} canEdit={user.canManageStock} />
      </div>
    </>
  );
}
