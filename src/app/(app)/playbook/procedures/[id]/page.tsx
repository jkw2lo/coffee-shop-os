import { getT } from "@/i18n/server";
import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { ChevronRight, History, Pencil, Play } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SopArchiveButton } from "@/components/playbook/sop-archive-button";
import { Badge, Card, LinkButton, Skeleton } from "@/components/ui";
import { getSop } from "@/lib/playbook/queries";
import { StepPhoto } from "@/components/step-photo";
import { getCurrentUser } from "@/lib/session";
import { ReadBanner } from "@/components/training/read-banner";
import { ReadStatusCard } from "@/components/training/read-status";
import { getPendingReads, getReadStatus } from "@/lib/training/receipts";

export default function SopPage({ params }: PageProps<"/playbook/procedures/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/playbook/procedures/[id]">, "params">) {
  const t = await getT();
  const { id } = await params;
  const [sop, user] = await Promise.all([getSop(id), getCurrentUser()]);
  if (!sop) notFound();
  const archived = sop.status === "archived";
  const [pending, status] = await Promise.all([
    getPendingReads(user),
    user.can.editPlaybook ? getReadStatus("sop", id) : Promise.resolve(null),
  ]);
  const mine = pending.find((p) => p.docType === "sop" && p.docId === id);

  return (
    <article>
      {mine && <ReadBanner docType="sop" pending={mine} />}
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500 print:hidden">
        <Link href="/playbook/procedures" className="hover:text-stone-800"><Tr text={"Procedures"} /></Link>
        {sop.category && (
          <>
            <ChevronRight className="size-4" />
            <span>{sop.category}</span>
          </>
        )}
      </nav>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-1.5 flex gap-1.5">
            {sop.status === "draft" && <Badge tone="amber"><Tr text={"Draft"} /></Badge>}
            {archived && <Badge><Tr text={"Archived"} /></Badge>}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{sop.title}</h2>
          {sop.summary && <p className="mt-1 max-w-2xl text-stone-600">{sop.summary}</p>}
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {!archived && sop.steps.length > 0 && (
            <LinkButton href={`/guide/${sop.id}`} variant={user.can.editPlaybook ? "secondary" : "primary"}>
              <Play className="size-4" /> <Tr text={"Step through"} />
            </LinkButton>
          )}
        {user.can.editPlaybook && (
          <>
            {!archived && (
              <LinkButton href={`/playbook/procedures/${sop.id}/edit`} variant="primary">
                <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
            )}
            <SopArchiveButton id={sop.id} archived={archived} />
          </>
        )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <ol className="space-y-4">
            {sop.steps.map((s, i) => (
              <li key={s.id} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800">
                  {i + 1}
                </span>
                <div className="pt-1">
                  <p className="text-stone-900">{s.text}</p>
                  {s.photo && <StepPhoto name={s.photo} alt={t("Step {n}: {text}", { n: i + 1, text: s.text })} />}
                  {s.note && (
                    <p className="mt-1 rounded-md bg-amber-50 px-2.5 py-1.5 text-sm text-amber-900">
                      {s.note}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <aside className="space-y-6 print:hidden">
          {sop.usedIn.length === 0 && user.can.editPlaybook && !archived && (
            <Card className="p-4">
              <h3 className="mb-1 text-sm font-semibold text-stone-900"><Tr text={"Not on a checklist yet"} /></h3>
              <p className="text-sm text-stone-600">
                <Tr text={"To have staff use this on shift, edit a checklist and pick this procedure under \"Linked procedure\" on the item it explains."} />
              </p>
              <Link href="/playbook/checklists" className="mt-2 inline-block text-sm font-medium text-brand-700 hover:underline">
                <Tr text={"Go to checklists"} />
              </Link>
            </Card>
          )}
          {sop.usedIn.length > 0 && (
            <Card className="p-4">
              <h3 className="mb-2 text-sm font-semibold text-stone-900"><Tr text={"Linked from checklists"} /></h3>
              <ul className="space-y-1">
                {sop.usedIn.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/playbook/checklists/${c.id}`}
                      className="text-sm text-brand-700 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <History className="size-4 text-stone-400" />{" "}<Tr text={"Version {version}"} vars={{ version: sop.version }} /></h3>
            <ol className="space-y-2.5">
              {sop.history.map((h) => (
                <li key={h.id} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium text-stone-800"><Tr text={"v{version}"} vars={{ version: h.version }} /></span>
                    <span className="text-xs text-stone-500">
                      <LocalDate value={h.createdAt} options={{
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }} />
                    </span>
                  </div>
                  <p className="text-stone-600">{h.changeNote}</p>
                  {h.changedBy && <p className="text-xs text-stone-400"><Tr text={"by {changedBy}"} vars={{ changedBy: h.changedBy }} /></p>}
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
      {status && <ReadStatusCard status={status} />}
    </article>
  );
}
