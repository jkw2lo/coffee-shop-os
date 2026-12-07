import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { PathEditor } from "@/components/training/path-editor";
import { getSopOptions } from "@/lib/playbook/queries";
import { getRecipeOptions } from "@/lib/recipes/queries";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "New training path" };

export default async function NewPathPage() {
  await requireCapability("manageTraining");
  const [sops, recipes] = await Promise.all([getSopOptions(), getRecipeOptions()]);
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"New training path"} /></h2>
      <PathEditor sops={sops} recipes={recipes} />
    </>
  );
}
