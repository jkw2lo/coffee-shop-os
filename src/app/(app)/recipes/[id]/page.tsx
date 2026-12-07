import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { getRecipeCost } from "@/lib/recipes/costs";
import { getRecipe } from "@/lib/recipes/queries";
import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";
import { RecipeView } from "./recipe-view";
import { ReadBanner } from "@/components/training/read-banner";
import { ReadStatusCard } from "@/components/training/read-status";
import { getPendingReads, getReadStatus } from "@/lib/training/receipts";

export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      <RecipeLoader params={params} />
    </Suspense>
  );
}

async function RecipeLoader({ params }: Pick<PageProps<"/recipes/[id]">, "params">) {
  const { id } = await params;
  const [recipe, user, { on }] = await Promise.all([getRecipe(id), getCurrentUser(), getFeatures()]);
  if (!recipe) notFound();
  const [cost, pending, status] = await Promise.all([
    user.canSeeCosts && on.vendors ? getRecipeCost(id) : Promise.resolve(null),
    getPendingReads(user),
    user.canEditRecipes ? getReadStatus("recipe", id) : Promise.resolve(null),
  ]);
  const mine = pending.find((p) => p.docType === "recipe" && p.docId === id);
  return (
    <>
      {mine && <ReadBanner docType="recipe" pending={mine} />}
      <RecipeView recipe={recipe} canEdit={user.canEditRecipes} cost={cost} />
      {status && <ReadStatusCard status={status} />}
    </>
  );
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
