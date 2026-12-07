import { redirect } from "next/navigation";
import type { Role } from "@/db/schema";
import { capabilitiesFor, type Capabilities, type Capability } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";

/** The signed-in person and what their role lets them do. */
export type CurrentUser = {
  id: string;
  name: string;
  role: Role;
  email: string | null;
  can: Capabilities;
  // Shorthands used widely in pages and actions.
  canEditRecipes: boolean;
  canSeeCosts: boolean;
  canManageStock: boolean;
};

/**
 * The current user, or a redirect to sign-in. Reads the session cookie, so
 * call it inside a Suspense boundary (the app layout provides one).
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const can = capabilitiesFor(user.role);
  return {
    ...user,
    can,
    canEditRecipes: can.editRecipes,
    canSeeCosts: can.seeCosts,
    canManageStock: can.manageStock,
  };
}

/** For pages: the current user, sent home if their role can't open the page. */
export async function requireCapability(capability: Capability): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user.can[capability]) redirect("/?denied=1");
  return user;
}
