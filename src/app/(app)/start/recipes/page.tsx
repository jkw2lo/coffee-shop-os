import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { items, recipes } from "@/db/schema";
import { ne } from "drizzle-orm";
import { StarterRecipePicker } from "@/components/setup/starter-recipe-picker";
import { PageHeader } from "@/components/ui";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Starter recipes" };

export default async function StarterRecipesPage() {
  const t = await getT();
  await requireCapability("editRecipes");
  const [recipeRows, itemRows] = await Promise.all([
    db.select({ name: recipes.name }).from(recipes).where(ne(recipes.status, "archived")),
    db.select({ name: items.name }).from(items),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/start" className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" />{" "}<Tr text={"Getting started"} /></Link>
      <PageHeader
        title={t("Starter recipes")}
        description={t("Tick the drinks you serve and we'll add them with typical amounts, sizes and steps. Anything they need, like the espresso shot or a syrup, comes along automatically. Edit them to match your shop afterwards.")}
      />
      <StarterRecipePicker
        recipeNames={recipeRows.map((r) => r.name)}
        itemNames={itemRows.map((i) => i.name)}
      />
    </div>
  );
}
