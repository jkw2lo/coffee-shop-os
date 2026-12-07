"use client";

import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Package,
  Sun,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Today", icon: Sun, description: "What needs doing now" },
  {
    href: "/recipes",
    label: "Recipes",
    icon: BookOpen,
    description: "Drinks, food, batch recipes and menus",
  },
  {
    href: "/playbook",
    label: "Playbook",
    icon: ClipboardCheck,
    description: "SOPs, checklists, training, equipment",
  },
  {
    href: "/stock",
    label: "Stock",
    icon: Package,
    description: "Inventory, ordering, vendors, packaging",
  },
  {
    href: "/plan",
    label: "Plan",
    icon: CalendarDays,
    description: "Forecast, schedule, marketing, reports",
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Items({
  pathname,
  variant,
}: {
  pathname: string;
  variant: "sidebar" | "tabs";
}) {
  return NAV_ITEMS.map((item) => {
    const active = isActive(pathname, item.href);
    const Icon = item.icon;
    if (variant === "tabs") {
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium",
            active ? "text-brand-800" : "text-stone-500",
          )}
        >
          <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} />
          {item.label}
        </Link>
      );
    }
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          active
            ? "bg-white/10 text-white"
            : "text-brand-100/75 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
        {item.label}
      </Link>
    );
  });
}

/** Nav links with the current section highlighted. */
export function ActiveNavItems({ variant }: { variant: "sidebar" | "tabs" }) {
  const pathname = usePathname();
  return <Items pathname={pathname} variant={variant} />;
}

/** Same links with nothing highlighted, shown while the path is resolving. */
export function StaticNavItems({ variant }: { variant: "sidebar" | "tabs" }) {
  return <Items pathname="" variant={variant} />;
}
