import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/stock/vendors">) {
  return <FeatureGate path="/stock/vendors">{children}</FeatureGate>;
}
