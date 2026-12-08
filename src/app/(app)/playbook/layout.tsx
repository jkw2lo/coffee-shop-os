import { getT } from "@/i18n/server";
import { SectionLayout } from "@/components/section-layout";
import { getFeatures } from "@/lib/feature-settings";
import { pathAllowed } from "@/core/features";
import { requireCapability } from "@/lib/session";

export default async function PlaybookLayout({ children }: LayoutProps<"/playbook">) {
  const t = await getT();
  const [, { on }] = await Promise.all([requireCapability("viewPlaybook"), getFeatures()]);
  return (
    <SectionLayout
      title={t("Playbook")}
      help="playbook"
      description={t("How the shop runs: daily checklists, food safety logs and procedures.")}
      tabs={[
        { href: "/playbook", label: "Today", exact: true },
        { href: "/playbook/checklists", label: "Checklists" },
        { href: "/playbook/procedures", label: "Procedures" },
        { href: "/playbook/logs", label: "Logs" },
        { href: "/playbook/equipment", label: "Equipment" },
        { href: "/playbook/compliance", label: "Compliance" },
        { href: "/playbook/training", label: "Training" },
      ].filter((t) => pathAllowed(t.href, on))}
    >
      {children}
    </SectionLayout>
  );
}
