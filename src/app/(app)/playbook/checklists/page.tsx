import { GuideTip } from "@/components/guide-tip/guide-tip";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, LinkButton } from "@/components/ui";
import { describeSchedule } from "@/core/playbook/format";
import { getChecklists, getSopList } from "@/lib/playbook/queries";
import { PlaybookHowItWorks } from "@/components/playbook/how-it-works";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Checklists" };

export default async function ChecklistsPage() {
  const t = await getT();
  const [all, user, sops] = await Promise.all([getChecklists(), getCurrentUser(), getSopList()]);
  const linked = new Set(all.flatMap((c) => c.items.map((i) => i.sopId).filter(Boolean)));
  const example = sops.find((s) => s.status === "active" && s.stepCount > 1 && linked.has(s.id)) ?? sops.find((s) => s.status === "active" && s.stepCount > 1) ?? null;
  const live = all.filter((c) => !c.archived);
  const archived = all.filter((c) => c.archived);
  return (
    <>
      <PlaybookHowItWorks example={example && { id: example.id, title: example.title }} canEdit={user.can.editPlaybook} />
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"The checklists your team runs, and when each is due."} />{" "}<InfoTip id="playbook.checklists" />
        </p>
        {user.can.editPlaybook && (
          <LinkButton href="/playbook/checklists/new" variant="primary" className="shrink-0">
            <Plus className="size-4" />{" "}<Tr text={"New checklist"} /></LinkButton>
        )}
      </div>
      {live.length === 0 ? (
        <EmptyState title={t("No checklists yet")} description={t("Start with opening and closing.")} />
      ) : (
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
          {live.map((c) => {
            const readings = c.items.filter((i) => i.kind === "temperature" || i.kind === "number").length;
            return (
              <li key={c.id}>
                <Link
                  href={`/playbook/checklists/${c.id}`}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-stone-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-stone-900">{c.name}</span>
                    <span className="block text-sm text-stone-500">{describeSchedule(c, t)}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm text-stone-500"><Tr text={"{length} items"} vars={{ length: c.items.length }} />{readings > 0 && (
                      <span className="block text-xs text-stone-400">{readings > 1 ? <Tr text={"{readings} readings"} vars={{ readings }} /> : <Tr text={"{readings} reading"} vars={{ readings }} />}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-stone-300" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {archived.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-stone-600"><Tr text={"Archived ({length})"} vars={{ length: archived.length }} /></summary>
          <ul className="mt-2 space-y-1">
            {archived.map((c) => (
              <li key={c.id}>
                <Link href={`/playbook/checklists/${c.id}`} className="text-sm text-stone-600 hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      <GuideTip id="checklists" />
    </>
  );
}
