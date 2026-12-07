import { ShopDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { connection } from "next/server";
import { DeleteImportButton } from "@/components/sales/delete-import-button";
import { MappingTable } from "@/components/sales/mapping-table";
import { SalesImporter } from "@/components/sales/sales-importer";
import { Card } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import { getImports, getMappings, getRecipeChoices } from "@/lib/sales/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Sales data" };

export default async function SalesDataPage() {
  await connection();
  const [loc, user] = await Promise.all([getMainLocation(), getCurrentUser()]);
  const [imports, mappings, recipes] = await Promise.all([
    getImports(loc.id),
    getMappings(loc.id),
    getRecipeChoices(),
  ]);

  return (
    <div className="space-y-6">
      {user.can.importSales && <SalesImporter />}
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
                  <span className="block font-medium text-stone-900">{i.filename}</span>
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
