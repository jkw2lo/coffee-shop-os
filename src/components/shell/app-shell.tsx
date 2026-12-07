import { Coffee } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LocaleBoundary } from "@/components/locale-boundary";
import { Skeleton } from "@/components/ui";
import { BarModeLink, RoleNav } from "./role-nav";
import { UserMenu } from "./user-menu";

function NavSkeleton({ variant }: { variant: "sidebar" | "tabs" }) {
  return variant === "sidebar" ? (
    <div className="space-y-2 px-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-8 rounded-lg bg-white/5" />
      ))}
    </div>
  ) : (
    <div className="h-14 flex-1" />
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-5 w-80" />
      <Skeleton className="h-64" />
    </div>
  );
}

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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-brand-950 px-3 py-4 pt-[max(1rem,env(safe-area-inset-top))] lg:flex print:hidden">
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
          <Suspense fallback={<NavSkeleton variant="sidebar" />}>
            <RoleNav variant="sidebar" />
          </Suspense>
        </nav>

        <div className="mt-auto space-y-2">
          <Suspense fallback={null}>
            <BarModeLink variant="sidebar" />
          </Suspense>
          <Suspense fallback={<div className="h-12" />}>
            <UserMenu variant="sidebar" />
          </Suspense>
        </div>
      </aside>

      {/* Top bar: phones and portrait tablets */}
      <header className="sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center pt-[env(safe-area-inset-top)] justify-between border-b border-stone-200 bg-white/90 px-4 backdrop-blur lg:hidden print:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand-800 text-white">
            <Coffee className="size-4" strokeWidth={2.25} />
          </span>
          <span className="text-sm font-semibold">{locationName}</span>
        </Link>
        <div className="flex items-center gap-1">
          <Suspense fallback={null}>
            <BarModeLink variant="header" />
          </Suspense>
          <Suspense fallback={<div className="size-10" />}>
            <UserMenu variant="header" />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12 print:p-0">
        {/* Pages read the signed-in user, which happens at request time. */}
        <Suspense fallback={<PageSkeleton />}>
          <LocaleBoundary>{children}</LocaleBoundary>
        </Suspense>
      </main>

      {/* Bottom tabs: phones and portrait tablets */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
      >
        <Suspense fallback={<NavSkeleton variant="tabs" />}>
          <RoleNav variant="tabs" />
        </Suspense>
      </nav>
    </div>
  );
}
