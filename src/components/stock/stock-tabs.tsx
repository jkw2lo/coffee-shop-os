"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const TABS = [
  { href: "/stock/items", label: "Items" },
  { href: "/stock/vendors", label: "Vendors" },
];
const SOON = ["Inventory", "Ordering"];

function Tabs({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Stock"
      className="mb-6 flex gap-1 overflow-x-auto border-b border-stone-200 print:hidden"
    >
      {TABS.map((t) => {
        const active = pathname === t.href || pathname.startsWith(`${t.href}/`);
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
      {SOON.map((label) => (
        <span
          key={label}
          className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm whitespace-nowrap text-stone-400"
          title="Coming soon"
        >
          {label} <span className="text-xs">· soon</span>
        </span>
      ))}
    </nav>
  );
}

export function ActiveStockTabs() {
  return <Tabs pathname={usePathname()} />;
}

export function StaticStockTabs() {
  return <Tabs pathname="" />;
}
