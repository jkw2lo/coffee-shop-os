import { Tr } from "@/components/tr";
import { X } from "lucide-react";
import Link from "next/link";
import { barOrder } from "@/lib/recipes/order";
import { getRecipeList } from "@/lib/recipes/queries";
import { BarIndex } from "./bar-index";

export default async function BarPage() {
  const recipes = barOrder(await getRecipeList());
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-white"><Tr text={"Bar mode"} /></h1>
        <Link
          href="/recipes"
          className="flex h-12 items-center gap-2 rounded-xl bg-white/10 px-4 text-lg font-medium text-white hover:bg-white/15"
        >
          <X className="size-5" />{" "}<Tr text={"Exit"} /></Link>
      </header>
      <BarIndex recipes={recipes} />
    </div>
  );
}
