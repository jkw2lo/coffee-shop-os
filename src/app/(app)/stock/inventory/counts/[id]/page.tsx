import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CountSheet } from "@/components/inventory/count-sheet";
import { Skeleton } from "@/components/ui";
import { getCount } from "@/lib/inventory/queries";
import { getCurrentUser } from "@/lib/session";

export default function CountPage({ params }: PageProps<"/stock/inventory/counts/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-3xl" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/stock/inventory/counts/[id]">, "params">) {
  const { id } = await params;
  const [count, user] = await Promise.all([getCount(id), getCurrentUser()]);
  if (!count) notFound();
  return <CountSheet count={count} userName={user.name} canCount={user.can.countInventory} />;
}
