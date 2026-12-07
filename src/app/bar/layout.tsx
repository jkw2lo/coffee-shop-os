import { Tr } from "@/components/tr";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { LocaleBoundary } from "@/components/locale-boundary";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Bar mode" };

export const viewport: Viewport = { themeColor: "#22140e" };

async function Gate({ children }: { children: React.ReactNode }) {
  await requireCapability("viewRecipes");
  return <LocaleBoundary>{children}</LocaleBoundary>;
}

/** Full-screen, high-contrast layout for a shared tablet on the bar. */
export default function BarLayout({ children }: LayoutProps<"/bar">) {
  return (
    <div className="min-h-dvh bg-brand-950 text-brand-50 selection:bg-brand-400/40">
      <Suspense fallback={<div className="p-8 text-2xl text-brand-200/60"><Tr text={"Loading…"} /></div>}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
