import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/runs">) {
  return <FeatureGate path="/playbook/runs">{children}</FeatureGate>;
}
