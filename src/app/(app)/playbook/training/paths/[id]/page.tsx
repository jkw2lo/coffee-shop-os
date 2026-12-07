import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { ChevronRight, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArchivePathButton, AssignPanel, UnassignButton } from "@/components/training/path-controls";
import { ProgressBar } from "@/components/training/progress-bar";
import { Badge, Card, LinkButton } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requireCapability } from "@/lib/session";
import { getAssignmentsForPath, getPath, getTrainees } from "@/lib/training/queries";

const KIND = { sop: "Procedure", recipe: "Recipe", task: "Hands-on" } as const;

export default async function PathPage({ params }: PageProps<"/playbook/training/paths/[id]">) {
  await connection();
  await requireCapability("manageTraining");
  const { id } = await params;
  const [path, assignments, trainees] = await Promise.all([getPath(id), getAssignmentsForPath(id), getTrainees()]);
  if (!path) notFound();
  const assignedIds = new Set(assignments.map((a) => a.userId));

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook/training" className="hover:text-stone-800"><Tr text={"Training"} /></Link>
        <ChevronRight className="size-4" />
        <span>{path.name}</span>
      </nav>
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {path.archived && <Badge className="mb-1"><Tr text={"Archived"} /></Badge>}
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{path.name}</h2>
          {path.description && <p className="text-stone-600">{path.description}</p>}
        </div>
        <div className="flex gap-2">
          <LinkButton href={`/playbook/training/paths/${path.id}/edit`}>
            <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
          <ArchivePathButton id={path.id} archived={path.archived} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <h3 className="mb-2 font-semibold text-stone-900"><Tr text={"People ({length})"} vars={{ length: assignments.length }} /></h3>
          <div className="mb-4">
            <AssignPanel
              pathId={path.id}
              people={trainees.filter((t) => !assignedIds.has(t.id)).map((t) => ({ ...t, role: ROLE_LABELS[t.role] }))}
            />
          </div>
          {assignments.length > 0 && (
            <Card className="divide-y divide-stone-100">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <Link href={`/playbook/training/a/${a.id}`} className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-stone-900 hover:underline">{a.userName}</span>
                      {a.completedAt ? (
                        <Badge tone="green"><Tr text={"Done"} />{" "}<LocalDate value={a.completedAt} options={{ month: "short", day: "numeric" }} />
                        </Badge>
                      ) : a.awaiting > 0 ? (
                        <Badge tone="blue"><Tr text={"{awaiting} to sign off"} vars={{ awaiting: a.awaiting }} /></Badge>
                      ) : null}
                    </span>
                    <ProgressBar done={a.done} total={a.total} className="mt-2 max-w-xs" />
                    <span className="text-xs text-stone-500"><Tr text={"{done} of {total}"} vars={{ done: a.done, total: a.total }} /></span>
                  </Link>
                  <UnassignButton id={a.id} name={a.userName} />
                </div>
              ))}
            </Card>
          )}
        </section>
        <section className="lg:col-span-2">
          <h3 className="mb-2 font-semibold text-stone-900"><Tr text={"Steps"} /></h3>
          <Card>
            <ol className="divide-y divide-stone-100">
              {path.steps.map((s, i) => (
                <li key={s.id} className="flex gap-3 px-4 py-2.5 text-sm">
                  <span className="w-5 text-stone-400">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    {s.href ? (
                      <Link href={s.href} className="text-stone-900 hover:underline">
                        {s.title}
                      </Link>
                    ) : (
                      <span className="text-stone-900">{s.title}</span>
                    )}
                    <span className="block text-xs text-stone-500">
                      {KIND[s.kind]}
                      {s.requiresSignoff && <Tr text={" · needs sign-off"} />}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </section>
      </div>
    </div>
  );
}
