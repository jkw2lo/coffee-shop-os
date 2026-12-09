import { FlaskConical } from "lucide-react";
import { connection } from "next/server";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";
import { isSampleShop, SAMPLE_PASSWORD, SAMPLE_TEAM } from "@/lib/data/sample-state";
import { StartRealShopButton } from "./sample-shop";

/** Today, in the sample shop: says so, lists everyone's sign-in, and offers a fresh start. */
export async function SampleBanner() {
  await connection();
  if (!(await isSampleShop())) return null;
  const [t, user] = await Promise.all([getT(), getCurrentUser()]);
  return (
    <section className="mb-8 rounded-xl bg-sky-50 p-5 ring-1 ring-sky-200">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-800">
          <FlaskConical className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">{t("This is a sample shop")}</h2>
          <p className="text-sm text-stone-700">
            {t("Look around and change anything. To see other roles, sign out and pick someone:")}{" "}
            {SAMPLE_TEAM.map((m) => `${m.name} ${m.pin}`).join(" · ")}.{" "}
            {t("Password for email sign-in: {password}", { password: SAMPLE_PASSWORD })}
          </p>
        </div>
        {user.can.manageSettings && <StartRealShopButton />}
      </div>
    </section>
  );
}
