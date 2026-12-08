import { Tr } from "@/components/tr";
import { X } from "lucide-react";
import Link from "next/link";
import { barOrder } from "@/core/recipes/order";
import { getRecipeList } from "@/lib/recipes/queries";
import { connection } from "next/server";
import { getLiveMenuRecipes } from "@/lib/menus/queries";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { BarIndex } from "./bar-index";

export default async function BarPage() {
  await connection();
  const [list, shop] = await Promise.all([getRecipeList(), getMainLocation()]);
  const recipes = barOrder(list);
  const onMenu = Object.fromEntries(await getLiveMenuRecipes(shopDate(nowMs(), shop.timezone)));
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
      <BarIndex recipes={recipes} onMenu={onMenu} />
    </div>
  );
}
