import { AlertTriangle, BadgeCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, Card } from "@/components/ui";
import { describeDays } from "@/lib/equipment/due";
import { DUE_TONE } from "@/lib/equipment/labels";
import { getUpkeepAlerts } from "@/lib/equipment/queries";
import { shopNow } from "@/lib/playbook/time";
import { getMainLocation } from "@/lib/shop";

/** Reported problems, maintenance due this week, and expiries within 30 days. */
export async function TodayUpkeep() {
  await connection();
  const loc = await getMainLocation();
  const a = await getUpkeepAlerts(loc.id, shopNow(loc.timezone).date);
  if (!a.issues.length && !a.tasks.length && !a.expiring.length) {
    return <Card className="p-4 text-sm text-stone-500">No maintenance or renewals due this week.</Card>;
  }
  return (
    <Card className="divide-y divide-stone-100">
      {a.issues.map((i) => (
        <Link key={i.id} href={`/playbook/equipment/${i.equipmentId}`} className="flex gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-stone-900">{i.equipmentName}: problem reported</span>
            <span className="block truncate text-xs text-stone-500">{i.description}</span>
          </span>
        </Link>
      ))}
      {a.tasks.slice(0, 5).map((t) => (
        <Link key={t.id} href={`/playbook/equipment/${t.equipmentId}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <Wrench className="size-4 shrink-0 text-stone-400" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-stone-900">{t.title}</span>
            <span className="text-xs text-stone-500">{t.equipmentName}</span>
          </span>
          <Badge tone={DUE_TONE[t.status]}>{t.status === "overdue" ? "Overdue" : t.status === "due" ? "Today" : describeDays(t.daysLeft)}</Badge>
        </Link>
      ))}
      {a.expiring.map((c) => (
        <Link key={c.id} href="/playbook/compliance" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <BadgeCheck className="size-4 shrink-0 text-stone-400" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-stone-900">{c.name}</span>
            <span className="text-xs text-stone-500">{c.holder || "Shop"}</span>
          </span>
          <Badge tone={c.status === "expired" ? "red" : "amber"}>
            {c.status === "expired" ? "Expired" : `Expires ${describeDays(c.daysLeft ?? 0)}`}
          </Badge>
        </Link>
      ))}
    </Card>
  );
}
