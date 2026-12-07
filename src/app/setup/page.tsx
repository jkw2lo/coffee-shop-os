import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { SetupForm } from "@/components/auth/setup-form";
import { hasAnyUsers } from "@/lib/auth/queries";

export const metadata: Metadata = { title: "Set up your shop" };

export default function SetupPage() {
  return (
    <AuthFrame title="Set up your shop" subtitle="Create the owner account. You can add your team next.">
      <Suspense fallback={<div className="h-96" />}>
        <Setup />
      </Suspense>
    </AuthFrame>
  );
}

async function Setup() {
  await connection();
  if (await hasAnyUsers()) redirect("/login");
  return <SetupForm />;
}
