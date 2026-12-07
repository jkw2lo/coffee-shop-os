import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { getRecipe } from "@/lib/recipes/queries";
import { getCurrentUser } from "@/lib/session";
import { RecipeView } from "./recipe-view";

export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      <RecipeLoader params={params} />
    </Suspense>
  );
}

async function RecipeLoader({ params }: Pick<PageProps<"/recipes/[id]">, "params">) {
  const { id } = await params;
  const [recipe, user] = await Promise.all([getRecipe(id), getCurrentUser()]);
  if (!recipe) notFound();
  return <RecipeView recipe={recipe} canEdit={user.canEditRecipes} />;
}

function RecipeSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-5 w-full max-w-lg" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-48" />
      </div>
    </div>
  );
}
