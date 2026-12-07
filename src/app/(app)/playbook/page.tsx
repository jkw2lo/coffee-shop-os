import type { Metadata } from "next";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Playbook" };

export default function PlaybookTodayPage() {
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
