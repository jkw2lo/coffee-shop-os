import type { Metadata } from "next";
import { WelcomeTour } from "@/components/welcome/welcome-tour";
import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const [user, features] = await Promise.all([getCurrentUser(), getFeatures()]);
  return <WelcomeTour name={user.name} enabled={features.enabled} canChoose={user.can.manageSettings} />;
}
