import { getT } from "@/i18n/server";
import { FeatureGate } from "@/components/feature-gate";
import { SectionLayout } from "@/components/section-layout";
import { requireCapability } from "@/lib/session";

export default async function PlanLayout({ children }: LayoutProps<"/plan">) {
  const t = await getT();
  await requireCapability("viewReports");
  return (
    <SectionLayout
      title={t("Plan")}
      help="plan"
      description={t("Sales, food cost and where stock goes, so you can plan ahead.")}
      tabs={[
        { href: "/plan", label: "Overview", exact: true },
        { href: "/plan/variance", label: "Variance" },
        { href: "/plan/sales", label: "Sales data" },
      ]}
      soon={["Forecast", "Schedule", "Marketing"]}
    >
      <FeatureGate path="/plan">{children}</FeatureGate>
    </SectionLayout>
  );
}
