import { MonitorPlay, Plus } from "lucide-react";
import type { Metadata } from "next";
import { LinkButton, PageHeader } from "@/components/ui";
import { getRecipeList } from "@/lib/recipes/queries";
import { RecipeBrowser } from "./recipe-browser";

export const metadata: Metadata = { title: "Recipes" };

export default async function RecipesPage() {
  const recipes = await getRecipeList();
  return (
    <>
      <PageHeader
        title="Recipes"
        description="Every drink, food item and batch recipe, with sizes, steps and allergens."
        actions={
          <>
            <LinkButton href="/bar" variant="secondary">
              <MonitorPlay className="size-4" /> Bar mode
            </LinkButton>
            <LinkButton href="/recipes/new" variant="primary">
              <Plus className="size-4" /> New recipe
            </LinkButton>
          </>
        }
      />
      <RecipeBrowser recipes={recipes} />
    </>
  );
}
