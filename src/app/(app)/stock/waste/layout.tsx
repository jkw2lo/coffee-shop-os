import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/stock/waste">) {
  return <FeatureGate path="/stock/waste">{children}</FeatureGate>;
}
