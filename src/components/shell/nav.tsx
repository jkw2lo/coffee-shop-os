"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { NAV_ITEMS } from "./nav-config";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Items({
  pathname,
  variant,
  allowed,
}: {
  pathname: string;
  variant: "sidebar" | "tabs";
  allowed?: string[];
}) {
  const t = useT();
  return NAV_ITEMS.filter((item) => !allowed || allowed.includes(item.href)).map((item) => {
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
          {t(item.label)}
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
        {t(item.label)}
      </Link>
    );
  });
}

/** Nav links with the current section highlighted. */
export function ActiveNavItems({
  variant,
  allowed,
}: {
  variant: "sidebar" | "tabs";
  allowed?: string[];
}) {
  const pathname = usePathname();
  return <Items pathname={pathname} variant={variant} allowed={allowed} />;
}

/** Same links with nothing highlighted, shown while the path is resolving. */
export function StaticNavItems({ variant }: { variant: "sidebar" | "tabs" }) {
  return <Items pathname="" variant={variant} />;
}
