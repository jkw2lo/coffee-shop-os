import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { RestoreForm } from "@/components/data/restore-form";
import { Card, PageHeader, Skeleton } from "@/components/ui";
import { getT } from "@/i18n/server";
import { capabilitiesFor } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Restore a backup" };

/** Owner only: replaces this shop with a backup. */
export default function DataRestorePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 max-w-2xl" />}>
      <Restore />
    </Suspense>
  );
}

async function Restore() {
  await connection();
  const [user, t] = await Promise.all([getSessionUser(), getT()]);
  if (!user || !capabilitiesFor(user.role).manageSettings) notFound();
  return (
    <>
      <PageHeader
        title={t("Restore a backup")}
        description={t("Replaces everything in this shop with a backup: recipes, procedures, stock, sales, team and photos.")}
      />
      <Card className="max-w-2xl p-5">
        <RestoreForm replacing />
      </Card>
    </>
  );
}
