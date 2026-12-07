import { Skeleton } from "@/components/ui";

/**
 * Placeholder shown the moment someone taps into a page, while its fresh data
 * loads. Used by loading.tsx files so navigation never waits on the database.
 */
export function PageSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-48" />
    </div>
  );
}

/** Dark placeholder for bar mode's full-screen pages. */
export function BarSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
      <div className="mb-8 h-9 w-48 animate-pulse rounded-lg bg-white/10" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/[0.06]" />
        ))}
      </div>
    </div>
  );
}

/** Plain placeholder for print pages. */
export function PrintSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-3xl space-y-4 px-6 py-8">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-64" />
    </div>
  );
}
