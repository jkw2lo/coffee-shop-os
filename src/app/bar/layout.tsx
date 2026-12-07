import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "Bar mode" };

export const viewport: Viewport = { themeColor: "#22140e" };

/** Full-screen, high-contrast layout for a shared tablet on the bar. */
export default function BarLayout({ children }: LayoutProps<"/bar">) {
  return (
    <div className="min-h-dvh bg-brand-950 text-brand-50 selection:bg-brand-400/40">
      {children}
    </div>
  );
}
