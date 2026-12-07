import { SectionLayout } from "@/components/section-layout";
import { requireCapability } from "@/lib/session";

export default async function PlaybookLayout({ children }: LayoutProps<"/playbook">) {
  await requireCapability("viewPlaybook");
  return (
    <SectionLayout
      title="Playbook"
      description="How the shop runs: daily checklists, food safety logs and procedures."
      tabs={[
        { href: "/playbook", label: "Today", exact: true },
        { href: "/playbook/checklists", label: "Checklists" },
        { href: "/playbook/procedures", label: "Procedures" },
        { href: "/playbook/logs", label: "Logs" },
        { href: "/playbook/equipment", label: "Equipment" },
        { href: "/playbook/compliance", label: "Compliance" },
        { href: "/playbook/training", label: "Training" },
      ]}
    >
      {children}
    </SectionLayout>
  );
}
