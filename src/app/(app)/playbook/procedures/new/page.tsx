import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SopEditor } from "@/components/playbook/sop-editor";
import { Skeleton } from "@/components/ui";
import { getSopCategories } from "@/lib/playbook/queries";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "New procedure" };

export default function NewSopPage() {
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"New procedure"} /></h2>
      {/* The editor creates fresh step ids per visit, so it renders at request time. */}
      <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  await requireCapability("editPlaybook");
  return <SopEditor categories={await getSopCategories()} />;
}
