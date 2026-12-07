import { SectionLayout } from "@/components/section-layout";
import { requireCapability } from "@/lib/session";

export default async function SettingsLayout({ children }: LayoutProps<"/settings">) {
  await requireCapability("manageTeam");
  return (
    <SectionLayout
      title="Settings"
      description="Your shop's details, who can sign in, and which features you use."
      tabs={[
        { href: "/settings", label: "Shop", exact: true },
        { href: "/settings/team", label: "Team" },
        { href: "/settings/features", label: "Features" },
      ]}
    >
      {children}
    </SectionLayout>
  );
}
