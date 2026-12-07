import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** A Today section heading with an optional link, anchored for the summary. */
export function TodaySection({
  id,
  title,
  info,
  link,
  children,
}: {
  id: string;
  title: ReactNode;
  info?: ReactNode;
  link?: { href: string; label: ReactNode };
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 font-semibold text-stone-900">
          {title} {info}
        </h2>
        {link && (
          <Link href={link.href} className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900">
            {link.label} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
