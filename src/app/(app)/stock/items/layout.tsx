import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/stock/items">) {
  return <FeatureGate path="/stock/items">{children}</FeatureGate>;
}
