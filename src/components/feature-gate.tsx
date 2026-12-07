import { EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { Card, LinkButton } from "@/components/ui";
import { getFeatures } from "@/lib/feature-settings";
import { FEATURES, featuresForPath, pathAllowed } from "@/lib/features";
import { getCurrentUser } from "@/lib/session";

/** Shows `children` only if the shop uses the feature behind `path`. */
export async function FeatureGate({ path, children }: { path: string; children: ReactNode }) {
  const { on } = await getFeatures();
  if (pathAllowed(path, on)) return children;
  const user = await getCurrentUser();
  const names = (featuresForPath(path) ?? []).map((f) => FEATURES[f].label).join(" or ");
  return (
    <Card className="mx-auto mt-6 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <EyeOff className="size-8 text-stone-300" />
      <p className="font-semibold text-stone-900">{names} is switched off</p>
      <p className="text-sm text-stone-600">
        Your shop isn&apos;t using this part of the app. Anything saved here before is still kept.
      </p>
      {user.can.manageSettings ? (
        <LinkButton href="/settings/features" variant="primary">
          Choose features
        </LinkButton>
      ) : (
        <p className="text-sm text-stone-500">Ask the owner if you need it.</p>
      )}
    </Card>
  );
}
