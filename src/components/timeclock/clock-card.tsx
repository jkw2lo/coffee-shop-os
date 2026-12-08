import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";
import { getOpenShift } from "@/lib/timeclock/queries";
import { nowMs } from "@/core/timeclock/hours";
import { connection } from "next/server";
import { ClockButtons } from "./clock-buttons";

/** Today's time clock for whoever is signed in. */
export async function ClockCard() {
  await connection();
  const [user, { on }] = await Promise.all([getCurrentUser(), getFeatures()]);
  if (!on.timeclock) return null;
  const shift = await getOpenShift(user.id);
  return (
    <section className="mb-6">
      <ClockButtons shift={shift} renderedAt={nowMs()} />
    </section>
  );
}
