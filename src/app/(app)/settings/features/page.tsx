import { Tr } from "@/components/tr";
import type { Metadata } from "next";
import { InfoTip } from "@/components/info-tip";
import { FeaturePicker } from "@/components/settings/feature-picker";
import { getFeatures } from "@/lib/feature-settings";

export const metadata: Metadata = { title: "Features" };

export default async function FeaturesPage() {
  const f = await getFeatures();
  return (
    <>
      <p className="mb-5 flex max-w-2xl items-center gap-1.5 text-sm text-stone-600"><Tr text={"Use as much or as little of the app as you like. Pick a mode, then switch single features on or off."} /><InfoTip id="settings.features" />
      </p>
      <FeaturePicker initial={f.enabled} chosen={f.chosen} initialGradual={f.gradual} />
    </>
  );
}
