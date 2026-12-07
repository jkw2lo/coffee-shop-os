import { cn } from "@/components/ui";

export function ProgressBar({ done, total, className }: { done: number; total: number; className?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-stone-200", className)} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full", done === total && total > 0 ? "bg-emerald-500" : "bg-brand-500")} style={{ width: `${pct}%` }} />
    </div>
  );
}
