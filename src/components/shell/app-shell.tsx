import { Coffee, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ActiveNavItems, StaticNavItems } from "./nav";

export function AppShell({
  locationName,
  children,
}: {
  locationName: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh lg:pl-60">
      {/* Sidebar: tablet landscape and up */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-brand-950 px-3 py-4 lg:flex print:hidden">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-3">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-400 text-brand-950">
            <Coffee className="size-5" strokeWidth={2.25} />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-white">Shop OS</span>
            <span className="block text-xs text-brand-200/70">{locationName}</span>
          </span>
        </Link>

        <nav className="flex flex-col gap-1" aria-label="Main">
          <Suspense fallback={<StaticNavItems variant="sidebar" />}>
            <ActiveNavItems variant="sidebar" />
          </Suspense>
        </nav>

        <div className="mt-auto">
          <Link
            href="/bar"
            className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5 text-sm font-medium text-brand-100 hover:bg-white/10"
          >
            <MonitorPlay className="size-5" strokeWidth={1.75} />
            <span>
              Bar mode
              <span className="block text-xs font-normal text-brand-200/60">
                Big-text recipes for the bar
              </span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Top bar: phones and portrait tablets */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-stone-200 bg-white/90 px-4 backdrop-blur lg:hidden print:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand-800 text-white">
            <Coffee className="size-4" strokeWidth={2.25} />
          </span>
          <span className="text-sm font-semibold">{locationName}</span>
        </Link>
        <Link
          href="/bar"
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 hover:bg-brand-50"
        >
          <MonitorPlay className="size-4" />
          Bar mode
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12 print:p-0">
        {children}
      </main>

      {/* Bottom tabs: phones and portrait tablets */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
      >
        <Suspense fallback={<StaticNavItems variant="tabs" />}>
          <ActiveNavItems variant="tabs" />
        </Suspense>
      </nav>
    </div>
  );
}
