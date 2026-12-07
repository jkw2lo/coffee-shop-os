import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderView } from "@/components/ordering/order-view";
import { Skeleton } from "@/components/ui";
import { getOrder } from "@/lib/ordering/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export default function OrderPage({ params }: PageProps<"/stock/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/stock/orders/[id]">, "params">) {
  const { id } = await params;
  const loc = await getMainLocation();
  const [order, user] = await Promise.all([getOrder(id, loc.name), getCurrentUser()]);
  if (!order) notFound();
  return (
    <OrderView
      order={order}
      showCosts={user.canSeeCosts}
      can={{ draft: user.can.draftOrders, send: user.can.sendOrders, receive: user.can.receiveOrders }}
    />
  );
}
