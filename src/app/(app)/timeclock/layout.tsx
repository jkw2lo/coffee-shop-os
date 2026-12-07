import { FeatureGate } from "@/components/feature-gate";

export default function Layout({ children }: LayoutProps<"/timeclock">) {
  return <FeatureGate path="/timeclock">{children}</FeatureGate>;
}
