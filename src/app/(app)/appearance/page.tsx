import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { AppearanceTip } from "@/components/appearance/appearance-tip";
import { MascotDesigner, ThemePicker } from "@/components/appearance/appearance-editor";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getT } from "@/i18n/server";
import { readAppearance } from "@/lib/appearance";
import { getBrandKit } from "@/lib/brand/queries";
import { getMascotSettings } from "@/lib/mascot-data";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Appearance" };

export default async function AppearancePage() {
  const [user, t, mascot, { kit, saved }] = await Promise.all([getCurrentUser(), getT(), getMascotSettings(), getBrandKit()]);
  const row = await db.query.users.findFirst({ where: eq(users.id, user.id), columns: { appearance: true } });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("Appearance")} info={<AppearanceTip />} description={t("Make the app feel like yours.")} />
      <ThemePicker initial={readAppearance(row?.appearance)} brandColor={saved ? kit.colors.primary : null} />
      <MascotDesigner initial={mascot} canEdit={user.can.manageBrand || user.can.manageSettings} />
    </div>
  );
}
