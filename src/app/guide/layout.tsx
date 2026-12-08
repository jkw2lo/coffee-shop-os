import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { LocaleBoundary } from "@/components/locale-boundary";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Step by step" };

export const viewport: Viewport = { themeColor: "#22140e" };

async function Gate({ children }: { children: React.ReactNode }) {
  await requireCapability("viewPlaybook");
  return <LocaleBoundary>{children}</LocaleBoundary>;
}

/** Full-screen, one-step-at-a-time guide through a procedure. */
export default function GuideLayout({ children }: LayoutProps<"/guide">) {
  return (
    <div className="min-h-dvh bg-brand-950 text-brand-50 selection:bg-brand-400/40">
      <Suspense fallback={null}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
