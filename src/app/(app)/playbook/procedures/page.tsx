import { GuideTip } from "@/components/guide-tip/guide-tip";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { ChevronRight, Play, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, LinkButton } from "@/components/ui";
import { getSopList } from "@/lib/playbook/queries";
import { getCurrentUser } from "@/lib/session";
import { PlaybookHowItWorks } from "@/components/playbook/how-it-works";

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

  const example = live.find((s) => s.stepCount > 1 && s.status === "active") ?? null;

  return (
    <>
      <PlaybookHowItWorks example={example && { id: example.id, title: example.title }} canEdit={user.can.editPlaybook} />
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
          action={
            user.can.editPlaybook ? (
              <LinkButton href="/start/checklists#procedures" variant="primary">
                <Plus className="size-4" /> {t("Add starter procedures")}
              </LinkButton>
            ) : undefined
          }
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
                  <li key={s.id} className="flex items-center hover:bg-stone-50">
                    <Link
                      href={`/playbook/procedures/${s.id}`}
                      className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-4"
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
                    {s.stepCount > 0 && (
                      <Link
                        href={`/guide/${s.id}`}
                        aria-label={t("Step through {title}", { title: s.title })}
                        title={t("Step through")}
                        className="mx-3 flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand-50 px-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
                      >
                        <Play className="size-4" />
                        <span className="hidden sm:inline"><Tr text={"Step through"} /></span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <GuideTip id="procedures" />
    </>
  );
}
