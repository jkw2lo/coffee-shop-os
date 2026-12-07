import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PathEditor } from "@/components/training/path-editor";
import { getSopOptions } from "@/lib/playbook/queries";
import { getRecipeOptions } from "@/lib/recipes/queries";
import { requireCapability } from "@/lib/session";
import { getPath } from "@/lib/training/queries";

export default async function EditPathPage({ params }: PageProps<"/playbook/training/paths/[id]/edit">) {
  await connection();
  await requireCapability("manageTraining");
  const { id } = await params;
  const [path, sops, recipes] = await Promise.all([getPath(id), getSopOptions(), getRecipeOptions()]);
  if (!path) notFound();
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"Edit {name}"} vars={{ name: path.name }} /></h2>
      <PathEditor path={path} sops={sops} recipes={recipes} />
    </>
  );
}
