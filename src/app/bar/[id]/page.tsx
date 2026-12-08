import { Tr } from "@/components/tr";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { barOrder } from "@/core/recipes/order";
import { getRecipe, getRecipeList } from "@/lib/recipes/queries";
import { BarRecipe } from "./bar-recipe";

export default function BarRecipePage({ params }: PageProps<"/bar/[id]">) {
  return (
    <Suspense
      fallback={<div className="p-8 text-2xl text-brand-200/60"><Tr text={"Loading…"} /></div>}
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/bar/[id]">, "params">) {
  const { id } = await params;
  const [recipe, list] = await Promise.all([getRecipe(id), getRecipeList()]);
  if (!recipe || recipe.status === "archived") notFound();

  // Swipe through recipes of the same type, in bar order.
  const siblings = barOrder(list).filter((r) => r.type === recipe.type);
  const index = siblings.findIndex((r) => r.id === id);
  const prev = index > 0 ? siblings[index - 1] : null;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;

  return (
    <BarRecipe
      key={recipe.id}
      recipe={recipe}
      prev={prev && { id: prev.id, name: prev.name }}
      next={next && { id: next.id, name: next.name }}
      position={index >= 0 ? { index: index + 1, total: siblings.length } : null}
    />
  );
}
