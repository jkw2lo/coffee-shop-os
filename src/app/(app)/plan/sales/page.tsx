import { ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { connection } from "next/server";
import { DeleteImportButton } from "@/components/sales/delete-import-button";
import { MappingTable } from "@/components/sales/mapping-table";
import { SalesImporter } from "@/components/sales/sales-importer";
import { Badge, Card } from "@/components/ui";
import { formatMoney } from "@/core/money";
import { getImports, getMappings, getRecipeChoices, getSalesSources } from "@/lib/sales/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Sales data" };

export default async function SalesDataPage() {
  await connection();
  const [loc, user] = await Promise.all([getMainLocation(), getCurrentUser()]);
  const [imports, mappings, recipes, sources] = await Promise.all([
    getImports(loc.id),
    getMappings(loc.id),
    getRecipeChoices(),
    getSalesSources(loc.id),
  ]);

  return (
    <div className="space-y-6">
      {user.can.importSales && <SalesImporter sources={sources} />}
      <MappingTable rows={mappings} recipes={recipes} canEdit={user.can.mapMenu} />
      <Card className="overflow-hidden">
        <h2 className="border-b border-stone-100 px-5 py-3 font-semibold text-stone-900"><Tr text={"Imports"} /></h2>
        {imports.length === 0 ? (
          <p className="px-5 py-4 text-sm text-stone-500"><Tr text={"No sales imported yet."} /></p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {imports.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium break-all text-stone-900">{i.source && <Badge tone="brand">{i.source}</Badge>}{i.filename}</span>
                  <span className="text-xs text-stone-500">
                    <ShopDate date={i.startDate} /> – <ShopDate date={i.endDate} year />{" "}<Tr text={"· {rowCount} lines · imported by {importedBy}"} vars={{ rowCount: i.rowCount, importedBy: i.importedBy }} /></span>
                </span>
                <span className="font-medium tabular-nums">{formatMoney(i.netSales)}</span>
                {user.can.importSales && <DeleteImportButton id={i.id} label={i.filename} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
