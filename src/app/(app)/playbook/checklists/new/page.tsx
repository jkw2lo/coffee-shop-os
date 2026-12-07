import type { Metadata } from "next";
import { Suspense } from "react";
import { ChecklistEditor } from "@/components/playbook/checklist-editor";
import { Skeleton } from "@/components/ui";
import { getSopOptions } from "@/lib/playbook/queries";

export const metadata: Metadata = { title: "New checklist" };

export default function NewChecklistPage() {
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900">New checklist</h2>
      <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  return <ChecklistEditor sops={await getSopOptions()} />;
}
