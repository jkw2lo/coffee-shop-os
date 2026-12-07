import { getT } from "@/i18n/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/ui";
import {
  getCategories,
  getItemOptions,
  getRecipeOptions,
} from "@/lib/recipes/queries";
import { requireCapability } from "@/lib/session";
import { RecipeEditor } from "../recipe-editor";

export const metadata: Metadata = { title: "New recipe" };

export default async function NewRecipePage() {
  const t = await getT();
  return (
    <>
      <PageHeader
        eyebrow={t("Recipes")}
        title={t("New recipe")}
        description={t("Add sizes, ingredients and steps. You can save it as a draft while you test.")}
      />
      {/* The editor creates fresh ids per visit, so it renders at request time. */}
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-72" />
            <Skeleton className="h-40" />
          </div>
        }
      >
        <NewRecipeEditor />
      </Suspense>
    </>
  );
}

async function NewRecipeEditor() {
  await requireCapability("editRecipes");
  const [items, recipeOptions, categories] = await Promise.all([
    getItemOptions(),
    getRecipeOptions(),
    getCategories(),
  ]);
  return (
    <RecipeEditor items={items} recipeOptions={recipeOptions} categories={categories} />
  );
}
