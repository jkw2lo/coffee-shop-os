import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/playbook/procedures">) {
  return <FeatureGate path="/playbook/procedures">{children}</FeatureGate>;
}
