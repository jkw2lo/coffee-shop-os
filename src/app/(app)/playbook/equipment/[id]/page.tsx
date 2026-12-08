import { notFound } from "next/navigation";
import { connection } from "next/server";
import { EquipmentDetailView } from "@/components/equipment/equipment-detail";
import { getEquipmentDetail } from "@/lib/equipment/queries";
import { getSopOptions } from "@/lib/playbook/queries";
import { shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export default async function EquipmentPage({ params }: PageProps<"/playbook/equipment/[id]">) {
  await connection();
  const [{ id }, loc, user, sops] = await Promise.all([params, getMainLocation(), getCurrentUser(), getSopOptions()]);
  const today = shopNow(loc.timezone).date;
  const item = await getEquipmentDetail(id, today);
  if (!item) notFound();
  return (
    <EquipmentDetailView
      item={item}
      sops={sops}
      today={today}
      can={{ manage: user.can.manageEquipment, maintain: user.can.doMaintenance }}
    />
  );
}
