import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/training">) {
  return <FeatureGate path="/playbook/training">{children}</FeatureGate>;
}
