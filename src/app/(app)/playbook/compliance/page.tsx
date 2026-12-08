import type { Metadata } from "next";
import { connection } from "next/server";
import { ComplianceManager } from "@/components/equipment/compliance-manager";
import { getComplianceList } from "@/lib/equipment/queries";
import { shopNow } from "@/core/playbook/time";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Compliance" };

export default async function CompliancePage() {
  await connection();
  const [loc, user] = await Promise.all([getMainLocation(), getCurrentUser()]);
  const rows = await getComplianceList(loc.id, shopNow(loc.timezone).date);
  return <ComplianceManager rows={rows} canEdit={user.can.manageCompliance} />;
}
