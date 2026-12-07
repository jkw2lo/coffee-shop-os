import { getT } from "@/i18n/server";
import { SectionLayout } from "@/components/section-layout";
import { requireCapability } from "@/lib/session";

export default async function SettingsLayout({ children }: LayoutProps<"/settings">) {
  const t = await getT();
  await requireCapability("manageTeam");
  return (
    <SectionLayout
      title={t("Settings")}
      description={t("Your shop's details, who can sign in, and which features you use.")}
      tabs={[
        { href: "/settings", label: "Shop", exact: true },
        { href: "/settings/team", label: "Team" },
        { href: "/settings/features", label: "Features" },
        { href: "/settings/ai", label: "AI helper" },
      ]}
    >
      {children}
    </SectionLayout>
  );
}
