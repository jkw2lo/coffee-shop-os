import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/stock/orders">) {
  return <FeatureGate path="/stock/orders">{children}</FeatureGate>;
}
