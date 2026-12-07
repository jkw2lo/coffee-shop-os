import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, LinkButton } from "@/components/ui";
import { getSopList } from "@/lib/playbook/queries";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Procedures" };

export default async function ProceduresPage() {
  const t = await getT();
  const [sops, user] = await Promise.all([getSopList(), getCurrentUser()]);
  const live = sops.filter((s) => s.status !== "archived");
  const groups = new Map<string, typeof live>();
  for (const s of live) {
    const key = s.category || "General";
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Step-by-step instructions for how things are done here."} />{" "}<InfoTip id="playbook.procedures" />
        </p>
        {user.can.editPlaybook && (
          <LinkButton href="/playbook/procedures/new" variant="primary" className="shrink-0">
            <Plus className="size-4" />{" "}<Tr text={"New procedure"} /></LinkButton>
        )}
      </div>
      {live.length === 0 ? (
        <EmptyState
          title={t("No procedures yet")}
          description={t("Write down how your shop opens, closes, cleans and serves.")}
        />
      ) : (
        <div className="space-y-8">
          {[...groups].map(([category, list]) => (
            <section key={category}>
              <h2 className="mb-3 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                {category}
              </h2>
              <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
                {list.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/playbook/procedures/${s.id}`}
                      className="flex items-center gap-4 px-4 py-3 hover:bg-stone-50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-medium text-stone-900">{s.title}</span>
                          {s.status === "draft" && <Badge tone="amber"><Tr text={"Draft"} /></Badge>}
                        </span>
                        {s.summary && (
                          <span className="block truncate text-sm text-stone-500">
                            {s.summary}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-sm text-stone-400">{s.stepCount === 1 ? <Tr text={"{stepCount} step"} vars={{ stepCount: s.stepCount }} /> : <Tr text={"{stepCount} steps"} vars={{ stepCount: s.stepCount }} />}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-stone-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
