import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LocaleBoundary } from "@/components/locale-boundary";
import { getSessionUser } from "@/lib/auth/session";

async function Gate({ children }: { children: ReactNode }) {
  if (!(await getSessionUser())) redirect("/login");
  return <LocaleBoundary>{children}</LocaleBoundary>;
}

/** Plain white pages for printing or saving as PDF. */
export default function PrintLayout({ children }: LayoutProps<"/print">) {
  return (
    <div className="min-h-dvh bg-white text-stone-900 print:text-black">
      <Suspense fallback={<div className="p-8 text-stone-400">…</div>}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
