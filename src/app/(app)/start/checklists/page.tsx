import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { checklists, sops } from "@/db/schema";
import { StarterProcedurePicker } from "@/components/setup/starter-procedure-picker";
import { StarterChecklistPicker } from "@/components/setup/starter-checklist-picker";
import { PageHeader } from "@/components/ui";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Starter checklists" };

export default async function StarterChecklistsPage() {
  const t = await getT();
  await requireCapability("editPlaybook");
  const [rows, sopRows] = await Promise.all([db.select({ name: checklists.name }).from(checklists), db.select({ title: sops.title }).from(sops)]);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/start" className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" />{" "}<Tr text={"Getting started"} /></Link>
      <PageHeader
        title={t("Starter checklists")}
        description={t("The checklists most cafés run every day. Add them as they are, then change items and times in the Playbook.")}
      />
      <StarterChecklistPicker existing={rows.map((r) => r.name)} />
      <section id="procedures" className="mt-12 scroll-mt-20">
        <h2 className="text-xl font-semibold text-stone-900">{t("Starter procedures")}</h2>
        <p className="mb-4 mt-1 text-sm text-stone-600">
          {t("Step-by-step instructions for the jobs on those checklists, with timers built in. They link themselves to matching checklist items, including ones you already have.")}
        </p>
        <StarterProcedurePicker existing={sopRows.map((r) => r.title)} />
      </section>
    </div>
  );
}
