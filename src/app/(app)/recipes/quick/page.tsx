import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { InfoTip } from "@/components/info-tip";
import { LinkButton, PageHeader } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getRecipe, getRecipeList } from "@/lib/recipes/queries";
import { QuickSheet, type QuickRecipe } from "./quick-sheet";
import { GuideTip } from "@/components/guide-tip/guide-tip";

export const metadata: Metadata = { title: "Quick sheet" };

/** Every live recipe's amounts on one screen, for checking mid-rush. */
export default async function QuickSheetPage() {
  await connection();
  const t = await getT();
  const list = (await getRecipeList()).filter((r) => r.status === "active");
  const details = (await Promise.all(list.map((r) => getRecipe(r.id)))).filter((r) => r !== null);
  const order = ["drink", "food", "batch"];
  const recipes: QuickRecipe[] = details
    .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
    .map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      category: r.category,
      allergens: r.allergens,
      yield: r.yieldQty ? { qty: r.yieldQty, unit: r.yieldUnit ?? "" } : null,
      variants: r.variants.map((v) => ({ id: v.id, name: v.name })),
      rows: r.components.map((c) => ({
        id: c.id,
        name: c.name,
        unit: c.unit,
        note: c.note,
        packaging: c.category === "packaging",
        amounts: c.amounts,
      })),
      steps: r.steps.map((s) => s.text),
    }));

  return (
    <>
      <PageHeader
        title={t("Quick sheet")}
        info={<InfoTip id="recipes.quick" />}
        description={t("Every recipe's amounts on one screen. Pick a size to see just that column.")}
        actions={
          <LinkButton href="/recipes" variant="secondary">
            <ArrowLeft className="size-4" /> {t("All recipes")}
          </LinkButton>
        }
      />
      <QuickSheet recipes={recipes} />
      <GuideTip id="quickSheet" />
    </>
  );
}
