import { getT } from "@/i18n/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/ui";
import {
  getCategories,
  getItemOptions,
  getRecipe,
  getRecipeOptions,
} from "@/lib/recipes/queries";
import { requireCapability } from "@/lib/session";
import { RecipeEditor } from "../../recipe-editor";

export default function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-72" />
          <Skeleton className="h-48" />
        </div>
      }
    >
      <EditLoader params={params} />
    </Suspense>
  );
}

async function EditLoader({
  params,
}: Pick<PageProps<"/recipes/[id]/edit">, "params">) {
  const t = await getT();
  await requireCapability("editRecipes");
  const { id } = await params;
  const [recipe, items, recipeOptions, categories] = await Promise.all([
    getRecipe(id),
    getItemOptions(),
    getRecipeOptions(),
    getCategories(),
  ]);
  if (!recipe || recipe.status === "archived") notFound();
  return (
    <>
      <PageHeader
        eyebrow={t("Edit recipe")}
        title={recipe.name}
        description={t("Saving creates version {n}. Add a short note about what changed so staff know.", { n: recipe.version + 1 })}
      />
      <RecipeEditor
        recipe={recipe}
        items={items}
        recipeOptions={recipeOptions}
        categories={categories}
      />
    </>
  );
}
