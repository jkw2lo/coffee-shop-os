import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChecklistEditor } from "@/components/playbook/checklist-editor";
import { Skeleton } from "@/components/ui";
import { getChecklist, getSopOptions } from "@/lib/playbook/queries";
import { requireCapability } from "@/lib/session";

export default function EditChecklistPage({ params }: PageProps<"/playbook/checklists/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/playbook/checklists/[id]/edit">, "params">) {
  await requireCapability("editPlaybook");
  const { id } = await params;
  const [checklist, sops] = await Promise.all([getChecklist(id), getSopOptions()]);
  if (!checklist) notFound();
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold text-stone-900"><Tr text={"Edit {name}"} vars={{ name: checklist.name }} /></h2>
      <p className="mb-4 text-sm text-stone-500"><Tr text={"Changes apply from the next run. Past logs keep what was recorded."} /></p>
      <ChecklistEditor checklist={checklist} sops={sops} />
    </>
  );
}
