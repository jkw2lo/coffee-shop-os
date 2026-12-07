import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { ChevronRight, Grid3x3, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ProgressBar } from "@/components/training/progress-bar";
import { Badge, Card, EmptyState, LinkButton } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getAllAssignments, getAssignmentsForUser, getPaths } from "@/lib/training/queries";

export const metadata: Metadata = { title: "Training" };

export default async function TrainingPage() {
  const t = await getT();
  await connection();
  const user = await getCurrentUser();
  const [mine, paths, all] = await Promise.all([
    getAssignmentsForUser(user.id),
    user.can.manageTraining ? getPaths() : Promise.resolve([]),
    user.can.manageTraining ? getAllAssignments() : Promise.resolve([]),
  ]);
  const waiting = all
    .filter((a) => a.userId !== user.id)
    .flatMap((a) => a.steps.filter((s) => s.state === "awaiting_signoff").map((s) => ({ a, s })));

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"My training"} />{" "}<InfoTip id="playbook.training" /></h2>
        {mine.length === 0 ? (
          <p className="text-sm text-stone-500"><Tr text={"Nothing assigned to you right now."} /></p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {mine.map((a) => (
              <Link key={a.id} href={`/playbook/training/a/${a.id}`} className="rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:ring-brand-300">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-stone-900">{a.pathName}</span>
                  {a.completedAt ? <Badge tone="green"><Tr text={"Complete"} /></Badge> : a.awaiting > 0 ? <Badge tone="blue"><Tr text={"{awaiting} to sign off"} vars={{ awaiting: a.awaiting }} /></Badge> : null}
                </div>
                <ProgressBar done={a.done} total={a.total} className="mt-3" />
                <p className="mt-1 text-xs text-stone-500"><Tr text={"{done} of {total} steps"} vars={{ done: a.done, total: a.total }} /></p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {user.can.manageTraining && (
        <>
          {waiting.length > 0 && (
            <section>
              <h2 className="mb-3 font-semibold text-stone-900"><Tr text={"Waiting for your sign-off ({length})"} vars={{ length: waiting.length }} /></h2>
              <Card className="divide-y divide-stone-100 ring-sky-200">
                {waiting.map(({ a, s }) => (
                  <Link key={`${a.id}-${s.id}`} href={`/playbook/training/a/${a.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-stone-50">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-stone-900">
                        {a.userName}: {s.title}
                      </span>
                      <span className="text-xs text-stone-500">{a.pathName}</span>
                    </span>
                    <ChevronRight className="size-4 text-stone-400" />
                  </Link>
                ))}
              </Card>
            </section>
          )}

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-stone-900"><Tr text={"Training paths"} /></h2>
              <div className="flex gap-2">
                <LinkButton href="/playbook/training/matrix" size="sm">
                  <Grid3x3 className="size-4" />{" "}<Tr text={"Skills matrix"} /></LinkButton>
                <LinkButton href="/playbook/training/paths/new" variant="primary" size="sm">
                  <Plus className="size-4" />{" "}<Tr text={"New path"} /></LinkButton>
              </div>
            </div>
            {paths.filter((p) => !p.archived).length === 0 ? (
              <EmptyState title={t("No training paths yet")} description={t("Build one from your procedures and recipes, e.g. New barista.")} />
            ) : (
              <Card className="divide-y divide-stone-100">
                {paths
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <Link key={p.id} href={`/playbook/training/paths/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-stone-50">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-stone-900">{p.name}</span>
                        {p.description && <span className="block truncate text-sm text-stone-500">{p.description}</span>}
                      </span>
                      <span className="shrink-0 text-right text-sm text-stone-500"><Tr text={"{length} steps"} vars={{ length: p.steps.length }} /><span className="block text-xs"><Tr text={"{completed} of {assigned} trained"} vars={{ completed: p.completed, assigned: p.assigned }} /></span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-stone-300" />
                    </Link>
                  ))}
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
