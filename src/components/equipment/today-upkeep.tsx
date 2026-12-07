import { getT } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { AlertTriangle, BadgeCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, Card } from "@/components/ui";
import { describeDays } from "@/lib/equipment/due";
import { DUE_TONE } from "@/lib/equipment/labels";
import { getUpkeepAlerts } from "@/lib/equipment/queries";
import { shopNow } from "@/lib/playbook/time";
import { InfoTip } from "@/components/info-tip";
import { TodaySection } from "@/components/today/today-section";
import { getMainLocation } from "@/lib/shop";

/** Reported problems, maintenance due this week, and expiries within 30 days. */
export async function TodayUpkeep() {
  const t = await getT();
  await connection();
  const loc = await getMainLocation();
  const a = await getUpkeepAlerts(loc.id, shopNow(loc.timezone).date);
  if (!a.issues.length && !a.tasks.length && !a.expiring.length) return null;
  return (
    <TodaySection
      id="upkeep"
      title={<Tr text={"Maintenance & renewals"} />}
      info={<InfoTip id="today.upkeep" />}
      link={{ href: "/playbook/equipment", label: <Tr text={"Equipment"} /> }}
    >
    <Card className="divide-y divide-stone-100">
      {a.issues.map((i) => (
        <Link key={i.id} href={`/playbook/equipment/${i.equipmentId}`} className="flex gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-stone-900"><Tr text={"{equipmentName}: problem reported"} vars={{ equipmentName: i.equipmentName }} /></span>
            <span className="block truncate text-xs text-stone-500">{i.description}</span>
          </span>
        </Link>
      ))}
      {a.tasks.slice(0, 5).map((task) => (
        <Link key={task.id} href={`/playbook/equipment/${task.equipmentId}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <Wrench className="size-4 shrink-0 text-stone-400" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-stone-900">{task.title}</span>
            <span className="text-xs text-stone-500">{task.equipmentName}</span>
          </span>
          <Badge tone={DUE_TONE[task.status]}>{task.status === "overdue" ? <Tr text={"Overdue"} /> : task.status === "due" ? <Tr text={"Today"} /> : describeDays(task.daysLeft, t)}</Badge>
        </Link>
      ))}
      {a.expiring.map((c) => (
        <Link key={c.id} href="/playbook/compliance" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-stone-50">
          <BadgeCheck className="size-4 shrink-0 text-stone-400" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-stone-900">{c.name}</span>
            <span className="text-xs text-stone-500">{c.holder || <Tr text={"Shop"} />}</span>
          </span>
          <Badge tone={c.status === "expired" ? "red" : "amber"}>
            {c.status === "expired" ? <Tr text={"Expired"} /> : t("Expires {when}", { when: describeDays(c.daysLeft ?? 0, t) })}
          </Badge>
        </Link>
      ))}
    </Card>
    </TodaySection>
  );
}
