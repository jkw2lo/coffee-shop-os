import { BookOpen, Play } from "lucide-react";
import Link from "next/link";
import { Tr } from "@/components/tr";
import { cn } from "@/components/ui";

/**
 * "How to: <procedure>" and a one-tap Step through, wherever a task links to
 * a procedure (checklist items, checklist runs, equipment upkeep).
 */
export function SopLinks({ id, title, newTab = false, className }: { id: string; title: string; newTab?: boolean; className?: string }) {
  const tab = newTab ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium", className)}>
      <Link href={`/playbook/procedures/${id}`} {...tab} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
        <BookOpen className="size-3.5 shrink-0" />
        <Tr text={"How to: {title}"} vars={{ title }} />
      </Link>
      <Link
        href={`/guide/${id}`}
        {...tab}
        className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
      >
        <Play className="size-3 shrink-0" />
        <Tr text={"Step through"} />
      </Link>
    </span>
  );
}
