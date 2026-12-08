import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MenuEditor } from "@/components/menus/menu-editor";
import { PageHeader, Skeleton } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getMenu } from "@/lib/menus/queries";
import { getRecipeList } from "@/lib/recipes/queries";
import { getCurrentUser } from "@/lib/session";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { connection } from "next/server";

export const metadata: Metadata = { title: "Menu" };

export default function MenuPage({ params }: PageProps<"/recipes/menus/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/recipes/menus/[id]">, "params">) {
  await connection();
  const [{ id }, user, shop, t, recipes] = await Promise.all([params, getCurrentUser(), getMainLocation(), getT(), getRecipeList()]);
  const menu = await getMenu(id, shopDate(nowMs(), shop.timezone));
  if (!menu) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/recipes/menus" className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" /> {t("Menus")}
      </Link>
      <PageHeader title={menu.name} />
      <MenuEditor
        key={menu.updatedAt.getTime()}
        menu={menu}
        recipes={recipes.filter((r) => r.status !== "archived" && r.type !== "batch").map((r) => ({ id: r.id, name: r.name, category: r.category }))}
        canEdit={user.can.editRecipes}
        canToggle={user.can.editRecipes || user.can.draftOrders}
        canDesign={user.can.manageBrand}
      />
    </div>
  );
}
