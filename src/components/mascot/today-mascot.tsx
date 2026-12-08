import { connection } from "next/server";
import { getT } from "@/i18n/server";
import { MASCOT_CHATTER, mascotLine } from "@/core/mascot";
import { getMascotSettings, getShopPulse } from "@/lib/mascot-data";
import { getCurrentUser } from "@/lib/session";
import { MascotGreeting } from "./mascot-greeting";

/** Today's greeting from the shop mascot, based on what's going on right now. */
export async function TodayMascot() {
  await connection();
  const settings = await getMascotSettings();
  if (!settings.enabled) return null;
  const [pulse, user, t] = await Promise.all([getShopPulse(), getCurrentUser(), getT()]);
  const { mood, text, vars } = mascotLine(pulse, user.name.split(" ")[0]);
  return <MascotGreeting settings={settings} mood={mood} line={t(text, vars)} chatter={MASCOT_CHATTER.map((c) => t(c))} />;
}
