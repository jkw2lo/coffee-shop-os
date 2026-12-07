import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { MonitorPlay, Plus } from "lucide-react";
import type { Metadata } from "next";
import { LinkButton, PageHeader } from "@/components/ui";
import { getRecipeList } from "@/lib/recipes/queries";
import { getCurrentUser } from "@/lib/session";
import { RecipeBrowser } from "./recipe-browser";

export const metadata: Metadata = { title: "Recipes" };

export default async function RecipesPage() {
  const t = await getT();
  const [recipes, user] = await Promise.all([getRecipeList(), getCurrentUser()]);
  return (
    <>
      <PageHeader
        title={t("Recipes")}
        info={<InfoTip id="recipes" />}
        description={t("Every drink, food item and batch recipe, with sizes, steps and allergens.")}
        actions={
          <>
            <LinkButton href="/bar" variant="secondary">
              <MonitorPlay className="size-4" />{" "}<Tr text={"Bar mode"} /></LinkButton>
            {user.canEditRecipes && (
              <LinkButton href="/recipes/new" variant="primary">
                <Plus className="size-4" />{" "}<Tr text={"New recipe"} /></LinkButton>
            )}
          </>
        }
      />
      <RecipeBrowser recipes={recipes} />
    </>
  );
}
