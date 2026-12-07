import type { Metadata } from "next";
import { VendorForm } from "@/components/stock/vendor-form";

export const metadata: Metadata = { title: "New vendor" };

export default function NewVendorPage() {
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900">New vendor</h2>
      <VendorForm />
    </>
  );
}
