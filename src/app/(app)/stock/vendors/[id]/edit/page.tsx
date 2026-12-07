import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VendorForm } from "@/components/stock/vendor-form";
import { Skeleton } from "@/components/ui";
import { getVendor } from "@/lib/stock/queries";
import { requireCapability } from "@/lib/session";

export default function EditVendorPage({ params }: PageProps<"/stock/vendors/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/stock/vendors/[id]/edit">, "params">) {
  await requireCapability("manageStock");
  const { id } = await params;
  const vendor = await getVendor(id);
  if (!vendor) notFound();
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"Edit {name}"} vars={{ name: vendor.name }} /></h2>
      <VendorForm vendor={vendor} />
    </>
  );
}
