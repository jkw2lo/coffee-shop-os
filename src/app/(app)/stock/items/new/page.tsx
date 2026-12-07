import type { Metadata } from "next";
import { ItemForm } from "@/components/stock/item-form";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "New item" };

export default function NewItemPage() {
  return (
    <div className="max-w-2xl">
      <h2 className="mb-4 text-lg font-semibold text-stone-900">New item</h2>
      <Card className="p-5">
        <ItemForm />
      </Card>
      <p className="mt-3 text-sm text-stone-500">
        After creating it, add the vendors that sell it and their prices.
      </p>
    </div>
  );
}
