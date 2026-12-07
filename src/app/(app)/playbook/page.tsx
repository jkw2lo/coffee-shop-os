import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { Skeleton } from "@/components/ui";
import { getFeatures } from "@/lib/feature-settings";

export const metadata: Metadata = { title: "Playbook" };

export default async function PlaybookTodayPage() {
  const { on } = await getFeatures();
  if (!on.checklists) {
    redirect(on.procedures ? "/playbook/procedures" : on.training ? "/playbook/training" : on.upkeep ? "/playbook/equipment" : "/");
  }
  return (
    <Suspense
      fallback={
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      }
    >
      <TodayChecklists />
    </Suspense>
  );
}
