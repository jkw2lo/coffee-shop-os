import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SopEditor } from "@/components/playbook/sop-editor";
import { Skeleton } from "@/components/ui";
import { getSop, getSopCategories } from "@/lib/playbook/queries";
import { requireCapability } from "@/lib/session";

export default function EditSopPage({ params }: PageProps<"/playbook/procedures/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 max-w-3xl" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/playbook/procedures/[id]/edit">, "params">) {
  await requireCapability("editPlaybook");
  const { id } = await params;
  const [sop, categories] = await Promise.all([getSop(id), getSopCategories()]);
  if (!sop || sop.status === "archived") notFound();
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold text-stone-900"><Tr text={"Edit {title}"} vars={{ title: sop.title }} /></h2>
      <p className="mb-4 text-sm text-stone-500"><Tr text={"Saving creates version {n}. Add a note so staff know what changed."} vars={{ n: sop.version + 1 }} /></p>
      <SopEditor sop={sop} categories={categories} />
    </>
  );
}
