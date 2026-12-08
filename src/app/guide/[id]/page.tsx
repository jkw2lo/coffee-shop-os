import { notFound } from "next/navigation";
import { StepThrough } from "@/components/guide/step-through";
import { getMascotSettings } from "@/lib/mascot-data";
import { getSop } from "@/lib/playbook/queries";

export default async function GuidePage({ params }: PageProps<"/guide/[id]">) {
  const { id } = await params;
  const [sop, mascot] = await Promise.all([getSop(id), getMascotSettings()]);
  if (!sop || sop.status === "archived" || sop.steps.length === 0) notFound();
  return (
    <StepThrough
      sop={{ id: sop.id, title: sop.title, summary: sop.summary, steps: sop.steps }}
      mascot={mascot.enabled ? mascot : null}
    />
  );
}
