import { Tr } from "@/components/tr";
import { EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { Card, LinkButton } from "@/components/ui";
import { getFeatures } from "@/lib/feature-settings";
import { FEATURES, featuresForPath, pathAllowed } from "@/core/features";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";

/** Shows `children` only if the shop uses the feature behind `path`. */
export async function FeatureGate({ path, children }: { path: string; children: ReactNode }) {
  const { on } = await getFeatures();
  if (pathAllowed(path, on)) return children;
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  const names = (featuresForPath(path) ?? []).map((f) => t(FEATURES[f].label)).join(t(" or "));
  return (
    <Card className="mx-auto mt-6 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <EyeOff className="size-8 text-stone-300" />
      <p className="font-semibold text-stone-900"><Tr text={"{names} is switched off"} vars={{ names }} /></p>
      <p className="text-sm text-stone-600"><Tr text={"Your shop isn't using this part of the app. Anything saved here before is still kept."} /></p>
      {user.can.manageSettings ? (
        <LinkButton href="/settings/features" variant="primary"><Tr text={"Choose features"} /></LinkButton>
      ) : (
        <p className="text-sm text-stone-500"><Tr text={"Ask the owner if you need it."} /></p>
      )}
    </Card>
  );
}
