import { ShopDate } from "@/components/local-date";
import { getT } from "@/i18n/server";
import { Tr } from "@/components/tr";
import { ChevronRight, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChecklistArchiveButton } from "@/components/playbook/checklist-archive-button";
import { StartRunButton } from "@/components/playbook/start-run-button";
import { Badge, Card, LinkButton, Skeleton } from "@/components/ui";
import { describeSchedule, formatReading } from "@/lib/playbook/format";
import { getChecklist, getRunSummaries } from "@/lib/playbook/queries";
import { addDays, shopNow } from "@/lib/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getShopTimezone } from "@/lib/shop";

const KIND: Record<string, string> = {
  check: "Tick",
  temperature: "Temp",
  number: "Reading",
  text: "Note",
};

export default function ChecklistPage({ params }: PageProps<"/playbook/checklists/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/playbook/checklists/[id]">, "params">) {
  const { id } = await params;
  const [c, user, t] = await Promise.all([getChecklist(id), getCurrentUser(), getT()]);
  if (!c) notFound();

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook/checklists" className="hover:text-stone-800"><Tr text={"Checklists"} /></Link>
        <ChevronRight className="size-4" />
        <span>{c.name}</span>
      </nav>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {c.archived && <Badge className="mb-1.5"><Tr text={"Archived"} /></Badge>}
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{c.name}</h2>
          <p className="text-stone-500">{describeSchedule(c, t)}</p>
          {c.description && <p className="mt-1 text-stone-600">{c.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {!c.archived && <StartRunButton checklistId={c.id}><Tr text={"Open today's"} /></StartRunButton>}
          {user.can.editPlaybook && (
            <>
              <LinkButton href={`/playbook/checklists/${c.id}/edit`}>
                <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
              <ChecklistArchiveButton id={c.id} archived={c.archived} />
            </>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <h3 className="border-b border-stone-100 px-5 py-3 font-semibold text-stone-900"><Tr text={"{length} items"} vars={{ length: c.items.length }} /></h3>
          <ol className="divide-y divide-stone-100">
            {c.items.map((i, idx) => (
              <li key={i.id} className="flex items-start gap-3 px-5 py-2.5 text-sm">
                <span className="w-5 shrink-0 text-stone-400">{idx + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="text-stone-900">{i.label}</span>
                  {!i.required && <span className="ml-1.5 text-xs text-stone-400"><Tr text={"optional"} /></span>}
                  {i.sopTitle && i.sopId && (
                    <Link
                      href={`/playbook/procedures/${i.sopId}`}
                      className="block text-xs text-brand-700 hover:underline"
                    ><Tr text={"How to: {sopTitle}"} vars={{ sopTitle: i.sopTitle }} /></Link>
                  )}
                </span>
                <span className="shrink-0 text-right text-xs text-stone-500">
                  {t(KIND[i.kind])}
                  {(i.min !== null || i.max !== null) && (
                    <span className="block">
                      {i.min !== null && i.max !== null
                        ? `${formatReading(i.min, i.unit)} – ${formatReading(i.max, i.unit)}`
                        : i.max !== null
                          ? `≤ ${formatReading(i.max, i.unit)}`
                          : `≥ ${formatReading(i.min, i.unit)}`}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        <aside>
          <Card className="p-4">
            <h3 className="mb-2 text-sm font-semibold text-stone-900"><Tr text={"Last 14 days"} /></h3>
            <Suspense fallback={<Skeleton className="h-32" />}>
              <RecentRuns checklistId={c.id} />
            </Suspense>
          </Card>
        </aside>
      </div>
    </div>
  );
}

async function RecentRuns({ checklistId }: { checklistId: string }) {
  await connection();
  const today = shopNow(await getShopTimezone()).date;
  const runs = await getRunSummaries({ fromDate: addDays(today, -13), checklistId });
  if (!runs.length) return <p className="text-sm text-stone-500"><Tr text={"Not run yet."} /></p>;
  return (
    <ul className="space-y-1.5">
      {runs.map((r) => (
        <li key={r.id}>
          <Link
            href={`/playbook/runs/${r.id}`}
            className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-stone-50"
          >
            <span className="text-stone-700"><ShopDate date={r.date} /></span>
            <span className="flex items-center gap-1.5">
              {r.outOfRange.length > 0 && <Badge tone="red"><Tr text={"{length} flag"} vars={{ length: r.outOfRange.length }} /></Badge>}
              {r.completedAt ? (
                <Badge tone="green"><Tr text={"Done"} /></Badge>
              ) : (
                <Badge tone="amber">
                  {r.doneCount}/{r.totalCount}
                </Badge>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
