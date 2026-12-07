import { I18nProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";
import { UserMenuButton } from "./user-menu-button";

export async function UserMenu({ variant }: { variant: "sidebar" | "header" }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  return (
    <I18nProvider locale={locale}>
    <UserMenuButton
      variant={variant}
      name={user.name}
      role={user.role}
      canOpenSettings={user.can.manageSettings || user.can.manageTeam}
      canSetUp={user.can.editRecipes}
      canSeeData={user.can.viewReports || user.can.manageStock}
    />
    </I18nProvider>
  );
}
