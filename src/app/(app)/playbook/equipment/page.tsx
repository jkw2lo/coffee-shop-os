import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { AlertTriangle, Plus, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Badge, EmptyState, LinkButton } from "@/components/ui";
import { describeDays } from "@/core/equipment/due";
import { DUE_TONE, EQUIPMENT_KIND_LABELS } from "@/core/equipment/labels";
import { getEquipmentList } from "@/lib/equipment/queries";
import { shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Equipment" };

export default async function EquipmentPage() {
  const t = await getT();
  await connection();
  const [loc, user] = await Promise.all([getMainLocation(), getCurrentUser()]);
  const list = await getEquipmentList(loc.id, shopNow(loc.timezone).date);
  const active = list.filter((e) => !e.archived);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Every machine, what maintenance it needs, and who to call when it breaks."} />{" "}<InfoTip id="playbook.equipment" />
        </p>
        {user.can.manageEquipment && (
          <LinkButton href="/playbook/equipment/new" variant="primary" className="shrink-0">
            <Plus className="size-4" />{" "}<Tr text={"Add equipment"} /></LinkButton>
        )}
      </div>
      {active.length === 0 ? (
        <EmptyState title={t("No equipment yet")} description={t("Add your espresso machine, grinders, fridges and ice machine.")} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {active.map((e) => (
            <Link
              key={e.id}
              href={`/playbook/equipment/${e.id}`}
              className="flex flex-col rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:ring-brand-300"
            >
              <div className="flex items-start justify-between gap-2">
                <span>
                  <span className="block font-semibold text-stone-900">{e.name}</span>
                  <span className="text-sm text-stone-500">
                    {[e.make, e.model].filter(Boolean).join(" ") || EQUIPMENT_KIND_LABELS[e.kind]}
                  </span>
                </span>
                {e.openIssues > 0 && (
                  <Badge tone="red">
                    <AlertTriangle className="mr-1 size-3" />{" "}{e.openIssues > 1 ? <Tr text={"{openIssues} problems"} vars={{ openIssues: e.openIssues }} /> : <Tr text={"{openIssues} problem"} vars={{ openIssues: e.openIssues }} />}
                  </Badge>
                )}
              </div>
              <div className="mt-auto space-y-1 pt-3 text-sm">
                {e.nextTask ? (
                  <p className="flex items-center gap-2 text-stone-600">
                    <Wrench className="size-4 shrink-0 text-stone-400" />
                    <span className="min-w-0 flex-1 truncate">{e.nextTask.title}</span>
                    <Badge tone={DUE_TONE[e.nextTask.status]}>
                      {e.nextTask.status === "overdue" ? <Tr text={"Overdue"} /> : t("Due {when}", { when: describeDays(e.nextTask.daysLeft, t) })}
                    </Badge>
                  </p>
                ) : (
                  <p className="text-stone-400"><Tr text={"No maintenance scheduled"} /></p>
                )}
                {(e.warranty.status === "urgent" || e.warranty.status === "soon") && e.warranty.daysLeft !== null && (
                  <p className="text-xs text-amber-700"><Tr text={"Warranty ends {daysLeft}"} vars={{ daysLeft: describeDays(e.warranty.daysLeft, t) }} /></p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
