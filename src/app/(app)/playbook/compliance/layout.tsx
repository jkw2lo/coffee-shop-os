import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/compliance">) {
  return <FeatureGate path="/playbook/compliance">{children}</FeatureGate>;
}
