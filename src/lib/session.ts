/**
 * Placeholder for authentication. Every request is treated as the shop owner
 * until sign-in and roles (owner, manager, shift lead, staff) are built.
 * Server actions already call this, so adding real auth means changing only
 * this function.
 */
export type CurrentUser = {
  name: string;
  role: "owner" | "manager" | "lead" | "staff";
  canEditRecipes: boolean;
  canSeeCosts: boolean;
  /** Add and edit items, vendors and prices. */
  canManageStock: boolean;
};

export async function getCurrentUser(): Promise<CurrentUser> {
  return {
    name: "Owner",
    role: "owner",
    canEditRecipes: true,
    canSeeCosts: true,
    canManageStock: true,
  };
}
