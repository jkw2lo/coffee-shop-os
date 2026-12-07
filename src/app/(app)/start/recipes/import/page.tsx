import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ne } from "drizzle-orm";
import { db } from "@/db";
import { items, recipes } from "@/db/schema";
import { RecipeImporter } from "@/components/setup/recipe-importer";
import { PageHeader } from "@/components/ui";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Import recipes" };

export default async function ImportRecipesPage() {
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
        title={t("Import recipes from a spreadsheet")}
        description={t("Already keep recipes in a spreadsheet? Bring them all in at once. You'll see a preview before anything is added.")}
      />
      <RecipeImporter recipeNames={recipeRows.map((r) => r.name)} itemNames={itemRows.map((i) => i.name)} />
    </div>
  );
}
