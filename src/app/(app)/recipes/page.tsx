import { GuideTip } from "@/components/guide-tip/guide-tip";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { CalendarRange, MonitorPlay, Plus, TableProperties } from "lucide-react";
import type { Metadata } from "next";
import { LinkButton, PageHeader } from "@/components/ui";
import { getRecipeList } from "@/lib/recipes/queries";
import { getCurrentUser } from "@/lib/session";
import { connection } from "next/server";
import { getLiveMenuRecipes } from "@/lib/menus/queries";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { RecipeBrowser } from "./recipe-browser";

export const metadata: Metadata = { title: "Recipes" };

export default async function RecipesPage() {
  await connection();
  const t = await getT();
  const [recipes, user, shop] = await Promise.all([getRecipeList(), getCurrentUser(), getMainLocation()]);
  const onMenu = Object.fromEntries(await getLiveMenuRecipes(shopDate(nowMs(), shop.timezone)));
  return (
    <>
      <PageHeader
        title={t("Recipes")}
        info={<InfoTip id="recipes" />}
        description={t("Every drink, food item and batch recipe, with sizes, steps and allergens.")}
        actions={
          <>
            <LinkButton href="/recipes/quick" variant="secondary">
              <TableProperties className="size-4" /> {t("Quick sheet")}
            </LinkButton>
            <LinkButton href="/recipes/menus" variant="secondary">
              <CalendarRange className="size-4" /> {t("Menus")}
            </LinkButton>
            <LinkButton href="/bar" variant="secondary">
              <MonitorPlay className="size-4" />{" "}<Tr text={"Bar mode"} /></LinkButton>
            {user.canEditRecipes && (
              <LinkButton href="/recipes/new" variant="primary">
                <Plus className="size-4" />{" "}<Tr text={"New recipe"} /></LinkButton>
            )}
          </>
        }
      />
      <RecipeBrowser recipes={recipes} onMenu={onMenu} />
      <GuideTip id="recipes" />
    </>
  );
}
