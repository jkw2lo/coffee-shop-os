import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { RestoreForm } from "@/components/data/restore-form";
import { Tr } from "@/components/tr";
import { hasAnyUsers } from "@/lib/auth/queries";

export const metadata: Metadata = { title: "Restore a backup" };

/** A new device: start from a backup instead of an empty shop. */
export default function SetupRestorePage() {
  return (
    <AuthFrame title="Restore a backup" subtitle="Bring your shop over from another device or from the full version.">
      <Suspense fallback={<div className="h-96" />}>
        <Restore />
      </Suspense>
      <p className="mt-4 text-center text-sm">
        <Link href="/setup" className="text-brand-700 underline underline-offset-2">
          <Tr text={"Start a new shop instead"} />
        </Link>
      </p>
    </AuthFrame>
  );
}

async function Restore() {
  await connection();
  if (await hasAnyUsers()) redirect("/login");
  return <RestoreForm replacing={false} />;
}
