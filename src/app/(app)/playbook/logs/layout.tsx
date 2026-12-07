import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/logs">) {
  return <FeatureGate path="/playbook/logs">{children}</FeatureGate>;
}
