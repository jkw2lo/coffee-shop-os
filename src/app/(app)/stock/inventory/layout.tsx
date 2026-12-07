import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/stock/inventory">) {
  return <FeatureGate path="/stock/inventory">{children}</FeatureGate>;
}
