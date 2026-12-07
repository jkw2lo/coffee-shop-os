import { SectionLayout } from "@/components/section-layout";

export default function PlaybookLayout({ children }: LayoutProps<"/playbook">) {
  return (
    <SectionLayout
      title="Playbook"
      description="How the shop runs: daily checklists, food safety logs and procedures."
      tabs={[
        { href: "/playbook", label: "Today", exact: true },
        { href: "/playbook/checklists", label: "Checklists" },
        { href: "/playbook/procedures", label: "Procedures" },
        { href: "/playbook/logs", label: "Logs" },
      ]}
      soon={["Training", "Equipment"]}
    >
      {children}
    </SectionLayout>
  );
}
