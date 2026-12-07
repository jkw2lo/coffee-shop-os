import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/equipment">) {
  return <FeatureGate path="/playbook/equipment">{children}</FeatureGate>;
}
