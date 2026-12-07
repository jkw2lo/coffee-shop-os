import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/checklists">) {
  return <FeatureGate path="/playbook/checklists">{children}</FeatureGate>;
}
