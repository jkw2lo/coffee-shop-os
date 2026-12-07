import { requireCapability } from "@/lib/session";

export default async function Layout({ children }: LayoutProps<"/assistant">) {
  await requireCapability("editRecipes");
  return children;
}
