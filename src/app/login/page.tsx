import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/auth-frame";
import { LoginScreen } from "@/components/auth/login-screen";
import { getPinPeople, hasAnyUsers } from "@/lib/auth/queries";
import { getSessionUser } from "@/lib/auth/session";
import { DEMO } from "@/lib/demo";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthFrame title="Sign in">
      <Suspense fallback={<div className="h-64" />}>
        <Login searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if (!(await hasAnyUsers())) redirect("/setup");
  if (await getSessionUser()) redirect("/");
  const { next } = await searchParams;
  const people = await getPinPeople();
  return <LoginScreen people={people} next={typeof next === "string" ? next : undefined} demo={DEMO} />;
}
