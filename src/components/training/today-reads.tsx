import { Tr } from "@/components/tr";
import { InfoTip } from "@/components/info-tip";
import { BellRing, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getPendingReads } from "@/lib/training/receipts";

/** Recipe and procedure changes this person still needs to read. Hidden when none. */
export async function TodayReads() {
  const user = await getCurrentUser();
  const pending = await getPendingReads(user);
  if (!pending.length) return null;
  return (
    <section id="reads" className="mb-8 scroll-mt-20">
      <h2 className="mb-3 flex items-center gap-2 font-semibold text-stone-900">
        <BellRing className="size-4 text-sky-700" />{" "}<Tr text={"Changes to read ({length})"} vars={{ length: pending.length }} />{" "}<InfoTip id="today.reads" />
      </h2>
      <Card className="divide-y divide-stone-100 ring-sky-200">
        {pending.map((p) => (
          <Link
            key={`${p.docType}:${p.docId}`}
            href={p.docType === "recipe" ? `/recipes/${p.docId}` : `/playbook/procedures/${p.docId}`}
            className="flex items-center gap-3 px-4 py-3 hover:bg-sky-50/50"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-stone-900">
                {p.title}
                <span className="ml-2 text-xs font-normal text-stone-500">
                  {p.docType === "recipe" ? <Tr text={"Recipe"} /> : <Tr text={"Procedure"} />}{" "}<Tr text={"· v{version}"} vars={{ version: p.version }} /></span>
              </span>
              <span className="block truncate text-sm text-stone-600">{p.changeNote}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-stone-400" />
          </Link>
        ))}
      </Card>
    </section>
  );
}
