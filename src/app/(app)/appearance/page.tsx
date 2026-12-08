import { ResetTipsButton } from "@/components/guide-tip/guide-tip-card";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { AppearanceTip } from "@/components/appearance/appearance-tip";
import { MascotDesigner, ThemePicker } from "@/components/appearance/appearance-editor";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getT } from "@/i18n/server";
import { readAppearance } from "@/core/appearance";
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
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <div>
          <h2 className="font-semibold text-stone-900">{t("Page tips")}</h2>
          <p className="text-sm text-stone-600">{t("Short tips pop up the first time you open a page. Bring them back on this device.")}</p>
        </div>
        <ResetTipsButton />
      </section>
    </div>
  );
}
