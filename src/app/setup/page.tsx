import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { SetupForm } from "@/components/auth/setup-form";
import { hasAnyUsers } from "@/lib/auth/queries";
import Link from "next/link";
import { Tr } from "@/components/tr";

export const metadata: Metadata = { title: "Set up your shop" };

export default function SetupPage() {
  return (
    <AuthFrame title="Set up your shop" subtitle="Create the owner account. You can add your team next.">
      <Suspense fallback={<div className="h-96" />}>
        <Setup />
      </Suspense>
      <p className="mt-4 text-center text-sm text-stone-600">
        <Tr text={"Moving from another device?"} />{" "}
        <Link href="/setup/restore" className="font-medium text-brand-700 underline underline-offset-2">
          <Tr text={"Restore a backup"} />
        </Link>
      </p>
    </AuthFrame>
  );
}

async function Setup() {
  await connection();
  if (await hasAnyUsers()) redirect("/login");
  return <SetupForm />;
}
