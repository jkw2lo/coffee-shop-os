import { Tr } from "@/components/tr";
import type { PoStatus } from "@/db/schema";
import { Badge } from "@/components/ui";

const LABEL: Record<PoStatus, string> = {
  draft: "Draft",
  sent: "Sent · awaiting delivery",
  received: "Received",
  cancelled: "Cancelled",
};
const TONE = { draft: "amber", sent: "blue", received: "green", cancelled: "neutral" } as const;

export function OrderStatusBadge({ status }: { status: PoStatus }) {
  return <Badge tone={TONE[status]}><Tr text={LABEL[status]} /></Badge>;
}
