import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge, Card, cn, LinkButton } from "@/components/ui";
import { formatShopDate } from "@/lib/playbook/time";
import type { ScheduleRow } from "@/lib/ordering/types";
import { formatTime } from "@/lib/stock/format";
import { StartOrderButton } from "./start-order-button";

/** Vendors in the order they need ordering, with today's first. */
export function OrderSchedule({
  rows,
  compact = false,
  canDraft,
}: {
  rows: ScheduleRow[];
  compact?: boolean;
  canDraft: boolean;
}) {
  const shown = compact
    ? rows.filter((r) => r.isToday || r.missedToday || r.openOrder?.status === "draft")
    : rows;
  if (compact && shown.length === 0) {
    return (
      <Card className="p-4 text-sm text-stone-500">
        No orders due today.{" "}
        <Link href="/stock/orders" className="font-medium text-brand-700 hover:underline">
          See the schedule
        </Link>
      </Card>
    );
  }
  return (
    <ul className="space-y-2">
      {shown.map((r) => (
        <li key={r.vendorId}>
          <Card
            className={cn(
              "flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3",
              r.missedToday && "ring-red-200",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium text-stone-900">{r.vendorName}</p>
              <p className="text-sm text-stone-500">
                {r.missedToday ? (
                  <span className="flex items-center gap-1 text-red-700">
                    <AlertTriangle className="size-3.5" /> Today&apos;s cutoff
                    {r.cutoffTime ? ` (${formatTime(r.cutoffTime)})` : ""} passed
                  </span>
                ) : r.nextOrderDate ? (
                  <>
                    {r.isToday ? "Order today" : `Next order ${formatShopDate(r.nextOrderDate)}`}
                    {r.cutoffTime && ` by ${formatTime(r.cutoffTime)}`}
                    {r.deliveryDate && ` · arrives ${formatShopDate(r.deliveryDate)}`}
                  </>
                ) : (
                  "No order days set"
                )}
              </p>
            </div>
            {r.suggestedCount > 0 && !r.openOrder && (
              <Badge tone="amber">
                {r.suggestedCount} item{r.suggestedCount > 1 ? "s" : ""} below par
              </Badge>
            )}
            {r.openOrder ? (
              <LinkButton
                href={`/stock/orders/${r.openOrder.id}`}
                size="sm"
                variant={r.openOrder.status === "draft" ? "primary" : "secondary"}
              >
                {r.openOrder.status === "draft" ? "Continue draft" : "Receive"}
                <ArrowRight className="size-4" />
              </LinkButton>
            ) : canDraft ? (
              <StartOrderButton
                vendorId={r.vendorId}
                variant={r.isToday || r.missedToday ? "primary" : "secondary"}
              >
                Start order
              </StartOrderButton>
            ) : null}
          </Card>
        </li>
      ))}
    </ul>
  );
}
