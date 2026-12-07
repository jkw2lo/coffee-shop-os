import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ChecklistEditor } from "@/components/playbook/checklist-editor";
import { Skeleton } from "@/components/ui";
import { getSopOptions } from "@/lib/playbook/queries";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "New checklist" };

export default function NewChecklistPage() {
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"New checklist"} /></h2>
      <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  await requireCapability("editPlaybook");
  return <ChecklistEditor sops={await getSopOptions()} />;
}
