import { getT, getLocale } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge, Card, cn, LinkButton } from "@/components/ui";
import { formatShopDate } from "@/core/playbook/time";
import type { ScheduleRow } from "@/core/ordering/types";
import { formatTime } from "@/core/stock/format";
import { StartOrderButton } from "./start-order-button";

/** Vendors in the order they need ordering, with today's first. */
export async function OrderSchedule({
  rows,
  compact = false,
  canDraft,
}: {
  rows: ScheduleRow[];
  compact?: boolean;
  canDraft: boolean;
}) {
  const t = await getT();
  const locale = await getLocale();
  const shown = compact
    ? rows.filter((r) => r.isToday || r.missedToday || r.openOrder?.status === "draft")
    : rows;
  if (compact && shown.length === 0) {
    return (
      <Card className="p-4 text-sm text-stone-500"><Tr text={"No orders due today."} />{" "}
        <Link href="/stock/orders" className="font-medium text-brand-700 hover:underline"><Tr text={"See the schedule"} /></Link>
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
                    <AlertTriangle className="size-3.5" />{" "}<Tr text={"Today's cutoff"} />{r.cutoffTime ? ` (${formatTime(r.cutoffTime, t)})` : ""}{" "}<Tr text={"passed"} /></span>
                ) : r.nextOrderDate ? (
                  <>
                    {r.isToday ? <Tr text={"Order today"} /> : t("Next order {date}", { date: formatShopDate(r.nextOrderDate, { locale }) })}
                    {r.cutoffTime && ` ${t("by {time}", { time: formatTime(r.cutoffTime, t) })}`}
                    {r.deliveryDate && ` · ${t("arrives {date}", { date: formatShopDate(r.deliveryDate, { locale }) })}`}
                  </>
                ) : (
                  <Tr text={"No order days set"} />
                )}
              </p>
            </div>
            {r.suggestedCount > 0 && !r.openOrder && (
              <Badge tone="amber">{r.suggestedCount > 1 ? <Tr text={"{suggestedCount} items"} vars={{ suggestedCount: r.suggestedCount }} /> : <Tr text={"{suggestedCount} item"} vars={{ suggestedCount: r.suggestedCount }} />}{" "}<Tr text={"below par"} /></Badge>
            )}
            {r.openOrder ? (
              <LinkButton
                href={`/stock/orders/${r.openOrder.id}`}
                size="sm"
                variant={r.openOrder.status === "draft" ? "primary" : "secondary"}
              >
                {r.openOrder.status === "draft" ? <Tr text={"Continue draft"} /> : <Tr text={"Receive"} />}
                <ArrowRight className="size-4" />
              </LinkButton>
            ) : canDraft ? (
              <StartOrderButton
                vendorId={r.vendorId}
                variant={r.isToday || r.missedToday ? "primary" : "secondary"}
              ><Tr text={"Start order"} /></StartOrderButton>
            ) : null}
          </Card>
        </li>
      ))}
    </ul>
  );
}
