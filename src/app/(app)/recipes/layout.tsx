import { requireCapability } from "@/lib/session";

export default async function RecipesLayout({ children }: LayoutProps<"/recipes">) {
  await requireCapability("viewRecipes");
  return children;
}
