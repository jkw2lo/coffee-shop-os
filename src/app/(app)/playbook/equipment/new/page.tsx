import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Add equipment" };

export default async function NewEquipmentPage() {
  await requireCapability("manageEquipment");
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"Add equipment"} /></h2>
      <EquipmentForm />
    </>
  );
}
