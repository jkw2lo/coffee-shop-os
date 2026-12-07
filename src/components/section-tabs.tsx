"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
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
  const t = useT();
  return (
    <nav
      aria-label={label}
      className="mb-6 flex gap-1 overflow-x-auto border-b border-stone-200 print:hidden"
    >
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
              active
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-800",
            )}
          >
            {t(tab.label)}
          </Link>
        );
      })}
      {soon.map((s) => (
        <span
          key={s}
          className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm whitespace-nowrap text-stone-400"
          title={t("Coming soon")}
        >
          {t(s)} <span className="text-xs"><Tr text={"· soon"} /></span>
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
