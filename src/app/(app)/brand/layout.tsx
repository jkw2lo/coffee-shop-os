import { getT } from "@/i18n/server";
import { FeatureGate } from "@/components/feature-gate";
import { SectionLayout } from "@/components/section-layout";
import { requireCapability } from "@/lib/session";

export default async function BrandLayout({ children }: LayoutProps<"/brand">) {
  const t = await getT();
  await requireCapability("manageBrand");
  return (
    <SectionLayout
      title={t("Brand")}
      help="branding"
      description={t("Your logo, colours and fonts, and everything you print with them.")}
      tabs={[
        { href: "/brand", label: "Studio", exact: true },
        { href: "/brand/kit", label: "Brand kit" },
        { href: "/brand/guide", label: "Logo & guide" },
        { href: "/brand/files", label: "Files" },
      ]}
    >
      <FeatureGate path="/brand">{children}</FeatureGate>
    </SectionLayout>
  );
}
