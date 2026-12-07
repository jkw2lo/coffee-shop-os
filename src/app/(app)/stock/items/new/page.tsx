import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { ItemForm } from "@/components/stock/item-form";
import { Card } from "@/components/ui";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "New item" };

export default async function NewItemPage() {
  await requireCapability("manageStock");
  return (
    <div className="max-w-2xl">
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"New item"} /></h2>
      <Card className="p-5">
        <ItemForm />
      </Card>
      <p className="mt-3 text-sm text-stone-500"><Tr text={"After creating it, add the vendors that sell it and their prices."} /></p>
    </div>
  );
}
