import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { Check, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Card, EmptyState } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requireCapability } from "@/lib/session";
import { getAllAssignments, getPaths, getTrainees } from "@/lib/training/queries";

export const metadata: Metadata = { title: "Skills matrix" };

export default async function MatrixPage() {
  const t = await getT();
  await connection();
  await requireCapability("manageTraining");
  const [people, paths, assignments] = await Promise.all([getTrainees(), getPaths(), getAllAssignments()]);
  const live = paths.filter((p) => !p.archived);
  const cell = new Map(assignments.map((a) => [`${a.userId}:${a.pathId}`, a]));

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook/training" className="hover:text-stone-800"><Tr text={"Training"} /></Link>
        <ChevronRight className="size-4" />
        <span><Tr text={"Skills matrix"} /></span>
      </nav>
      <p className="mb-4 text-sm text-stone-600"><Tr text={"Who's trained on what. Open a cell to see their progress or sign off steps."} />{" "}<InfoTip id="training.matrix" /></p>
      {live.length === 0 ? (
        <EmptyState title={t("No training paths yet")} />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                <th className="sticky left-0 bg-stone-50 px-4 py-2.5 font-medium"><Tr text={"Person"} /></th>
                {live.map((p) => (
                  <th key={p.id} className="px-3 py-2.5 font-medium">
                    <Link href={`/playbook/training/paths/${p.id}`} className="hover:text-stone-800 hover:underline">
                      {p.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {people.map((u) => (
                <tr key={u.id}>
                  <td className="sticky left-0 bg-white px-4 py-2.5">
                    <span className="font-medium text-stone-900">{u.name}</span>
                    <span className="block text-xs text-stone-500"><Tr text={ROLE_LABELS[u.role]} /></span>
                  </td>
                  {live.map((p) => {
                    const a = cell.get(`${u.id}:${p.id}`);
                    if (!a) return <td key={p.id} className="px-3 py-2.5 text-stone-300">—</td>;
                    return (
                      <td key={p.id} className="px-3 py-2.5">
                        <Link href={`/playbook/training/a/${a.id}`} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-stone-100">
                          {a.completedAt ? (
                            <>
                              <Check className="size-4 text-emerald-600" strokeWidth={3} />
                              <span className="text-stone-700">
                                <LocalDate value={a.completedAt} options={{ month: "short", day: "numeric" }} />
                              </span>
                            </>
                          ) : (
                            <span className="tabular-nums text-stone-700">
                              {a.done}/{a.total}
                              {a.awaiting > 0 && <span className="ml-1 text-xs text-sky-700"><Tr text={"({awaiting} to sign off)"} vars={{ awaiting: a.awaiting }} /></span>}
                            </span>
                          )}
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
