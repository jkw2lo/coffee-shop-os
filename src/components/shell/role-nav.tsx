import { MonitorPlay } from "lucide-react";
import Link from "next/link";
import { getFeatures } from "@/lib/feature-settings";
import { playbookVisible, stockVisible } from "@/core/features";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";
import { ActiveNavItems } from "./nav";
import { NAV_ITEMS } from "./nav-config";

/** Navigation showing only the sections the user's role can open. */
export async function RoleNav({ variant }: { variant: "sidebar" | "tabs" }) {
  const [user, { on }, locale] = await Promise.all([getCurrentUser(), getFeatures(), getLocale()]);
  const allowed = NAV_ITEMS.map((i) => i.href).filter(
    (href) =>
      (href !== "/recipes" || user.can.viewRecipes) &&
      (href !== "/playbook" || (user.can.viewPlaybook && playbookVisible(on))) &&
      (href !== "/stock" || stockVisible(on)) &&
      (href !== "/plan" || (user.can.viewReports && on.sales)) &&
      (href !== "/brand" || (user.can.manageBrand && on.brand)),
  );
  return (
    <I18nProvider locale={locale}>
      <ActiveNavItems variant={variant} allowed={allowed} />
    </I18nProvider>
  );
}

export async function BarModeLink({ variant }: { variant: "sidebar" | "header" }) {
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  if (!user.can.viewRecipes) return null;
  if (variant === "header") {
    return (
      <Link
        href="/bar"
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-800 hover:bg-brand-50"
      >
        <MonitorPlay className="size-4" />
        {t("Bar mode")}
      </Link>
    );
  }
  return (
    <Link
      href="/bar"
      className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5 text-sm font-medium text-brand-100 hover:bg-white/10"
    >
      <MonitorPlay className="size-5" strokeWidth={1.75} />
      <span>
        {t("Bar mode")}
        <span className="block text-xs font-normal text-brand-200/60">{t("Big-text recipes for the bar")}</span>
      </span>
    </Link>
  );
}
