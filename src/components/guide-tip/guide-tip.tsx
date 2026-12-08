import { getT } from "@/i18n/server";
import { GUIDE_TIPS, type GuideTipId } from "@/core/guide-tips";
import { getMascotSettings } from "@/lib/mascot-data";
import { GuideTipCard } from "./guide-tip-card";

/** A one-time tip for this page, from the shop mascot. Render near the end of a page. */
export async function GuideTip({ id }: { id: GuideTipId }) {
  const [t, mascot] = await Promise.all([getT(), getMascotSettings()]);
  const tip: { title: string; body: string; target?: string } = GUIDE_TIPS[id];
  return (
    <GuideTipCard
      id={id}
      title={t(tip.title)}
      body={t(tip.body)}
      target={tip.target}
      mascot={mascot.enabled ? mascot : null}
    />
  );
}
