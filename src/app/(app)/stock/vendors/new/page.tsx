import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { VendorForm } from "@/components/stock/vendor-form";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "New vendor" };

export default async function NewVendorPage() {
  await requireCapability("manageStock");
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"New vendor"} /></h2>
      <VendorForm />
    </>
  );
}
