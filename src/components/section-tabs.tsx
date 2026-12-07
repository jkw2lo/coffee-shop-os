"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

export type SectionTab = {
  href: string;
  label: string;
  /** Match only this exact path (for a section's index tab). */
  exact?: boolean;
};

function Tabs({
  label,
  tabs,
  soon = [],
  pathname,
}: {
  label: string;
  tabs: SectionTab[];
  soon?: string[];
  pathname: string;
}) {
  return (
    <nav
      aria-label={label}
      className="mb-6 flex gap-1 overflow-x-auto border-b border-stone-200 print:hidden"
    >
      {tabs.map((t) => {
        const active = t.exact
          ? pathname === t.href
          : pathname === t.href || pathname.startsWith(`${t.href}/`);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
              active
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-800",
            )}
          >
            {t.label}
          </Link>
        );
      })}
      {soon.map((s) => (
        <span
          key={s}
          className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm whitespace-nowrap text-stone-400"
          title="Coming soon"
        >
          {s} <span className="text-xs">· soon</span>
        </span>
      ))}
    </nav>
  );
}

/** Section sub-navigation with the current tab highlighted. */
export function ActiveSectionTabs(props: { label: string; tabs: SectionTab[]; soon?: string[] }) {
  return <Tabs {...props} pathname={usePathname()} />;
}

/** Same tabs with nothing highlighted, while the path resolves. */
export function StaticSectionTabs(props: { label: string; tabs: SectionTab[]; soon?: string[] }) {
  return <Tabs {...props} pathname="" />;
}
