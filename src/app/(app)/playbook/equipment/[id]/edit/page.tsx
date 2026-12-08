import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { getEquipmentDetail } from "@/lib/equipment/queries";
import { shopNow } from "@/core/playbook/time";
import { requireCapability } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export default async function EditEquipmentPage({ params }: PageProps<"/playbook/equipment/[id]/edit">) {
  await connection();
  await requireCapability("manageEquipment");
  const [{ id }, loc] = await Promise.all([params, getMainLocation()]);
  const e = await getEquipmentDetail(id, shopNow(loc.timezone).date);
  if (!e) notFound();
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-stone-900"><Tr text={"Edit {name}"} vars={{ name: e.name }} /></h2>
      <EquipmentForm item={e} />
    </>
  );
}
