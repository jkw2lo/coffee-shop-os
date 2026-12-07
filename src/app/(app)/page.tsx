import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { InfoTip } from "@/components/info-tip";
import { ArrowRight, BookOpen, MonitorPlay, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { TodayLowStock, TodayOrders } from "@/components/today-stock";
import { TodayUpkeep } from "@/components/equipment/today-upkeep";
import { TodayReads } from "@/components/training/today-reads";
import { SetupBanner } from "@/components/setup/setup-banner";
import { GradualCard } from "@/components/setup/gradual-card";
import { Badge, Card, PageHeader, Skeleton } from "@/components/ui";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import { getRecipeList } from "@/lib/recipes/queries";
import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";

export default async function TodayPage({ searchParams }: PageProps<"/">) {
  const t = await getT();
  const [user, { denied }, { on }] = await Promise.all([getCurrentUser(), searchParams, getFeatures()]);
  const recipes = user.can.viewRecipes ? await getRecipeList() : [];
  const active = recipes.filter((r) => r.status !== "archived");
  const recent = [...active].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const drafts = active.filter((r) => r.status === "draft").length;
  const sideColumn = on.inventory || (user.can.viewPlaybook && on.upkeep);

  return (
    <>
      <PageHeader title={t("Today")} info={<InfoTip id="today" />} description={t("Hi {split}. Here's what needs doing now.", { split: user.name.split(" ")[0] })} />

      {denied && (
        <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200"><Tr text={"Your role can't open that page. Ask the owner if you need access."} /></p>
      )}

      {user.can.editRecipes && (
        <Suspense fallback={null}>
          <SetupBanner />
        </Suspense>
      )}

      {user.can.manageSettings && (
        <Suspense fallback={null}>
          <GradualCard />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <TodayReads />
      </Suspense>

      {user.can.viewPlaybook && on.checklists && (
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Checklists"} />{" "}<InfoTip id="today.checklists" /></h2>
          <Link
            href="/playbook"
            className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
          ><Tr text={"Playbook"} />{" "}<ArrowRight className="size-4" />
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="grid gap-3 md:grid-cols-2">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          }
        >
          <TodayChecklists />
        </Suspense>
      </section>
      )}

      {user.can.viewRecipes && (
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href={user.canEditRecipes ? "/recipes/new" : "/recipes"}
          className="flex items-center gap-3 rounded-xl bg-brand-800 p-4 text-white shadow-sm hover:bg-brand-900"
        >
          <Plus className="size-6 shrink-0" />
          <span>
            <span className="block font-semibold">{user.canEditRecipes ? <Tr text={"New recipe"} /> : <Tr text={"Recipes"} />}</span>
            <span className="block text-sm text-brand-100/80">
              {user.canEditRecipes ? <Tr text={"Drink, food or batch"} /> : <Tr text={"Look up any drink or batch"} />}
            </span>
          </span>
        </Link>
        <Link
          href="/bar"
          className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50"
        >
          <MonitorPlay className="size-6 shrink-0 text-brand-700" />
          <span>
            <span className="block font-semibold"><Tr text={"Bar mode"} /></span>
            <span className="block text-sm text-stone-500"><Tr text={"Big text for the bar tablet"} /></span>
          </span>
        </Link>
        <Link
          href="/recipes"
          className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50"
        >
          <BookOpen className="size-6 shrink-0 text-brand-700" />
          <span>
            <span className="block font-semibold"><Tr text={"{length} recipes"} vars={{ length: active.length }} /></span>
            <span className="block text-sm text-stone-500">
              {drafts ? t(drafts === 1 ? "{n} draft to finish" : "{n} drafts to finish", { n: drafts }) : <Tr text={"All published"} />}
            </span>
          </span>
        </Link>
      </div>

      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {user.can.viewRecipes && (
        <section className={sideColumn ? "lg:col-span-3" : "lg:col-span-5"}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-stone-900"><Tr text={"Recently updated recipes"} /></h2>
            <Link
              href="/recipes"
              className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
            ><Tr text={"All recipes"} />{" "}<ArrowRight className="size-4" />
            </Link>
          </div>
          <Card className="divide-y divide-stone-100">
            {recent.map((r) => (
              <Link
                key={r.id}
                href={`/recipes/${r.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-stone-50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-stone-900">{r.name}</span>
                  <span className="block text-sm text-stone-500">
                    <Tr text={RECIPE_TYPE_LABELS[r.type]} />
                    {r.category && ` · ${r.category}`}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-stone-500">
                  {r.status === "draft" && <Badge tone="amber"><Tr text={"Draft"} /></Badge>}
                  <LocalDate value={r.updatedAt} />
                </span>
              </Link>
            ))}
            {recent.length === 0 && (
              <p className="px-4 py-6 text-sm text-stone-500"><Tr text={"No recipes yet."} /></p>
            )}
          </Card>
        </section>
        )}

        {sideColumn && (
        <section className="space-y-6 lg:col-span-2">
          {on.inventory && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Orders due"} />{" "}<InfoTip id="today.orders" /></h2>
              <Link
                href="/stock/orders"
                className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              ><Tr text={"Orders"} />{" "}<ArrowRight className="size-4" />
              </Link>
            </div>
            <Suspense fallback={<Skeleton className="h-20" />}>
              <TodayOrders />
            </Suspense>
          </div>
          )}
          {user.can.viewPlaybook && on.upkeep && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Maintenance & renewals"} />{" "}<InfoTip id="today.upkeep" /></h2>
                <Link
                  href="/playbook/equipment"
                  className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
                ><Tr text={"Equipment"} />{" "}<ArrowRight className="size-4" />
                </Link>
              </div>
              <Suspense fallback={<Skeleton className="h-24" />}>
                <TodayUpkeep />
              </Suspense>
            </div>
          )}
          {on.inventory && (
          <div>
            <h2 className="mb-3 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Low stock"} />{" "}<InfoTip id="today.lowStock" /></h2>
            <Suspense fallback={<Skeleton className="h-32" />}>
              <TodayLowStock />
            </Suspense>
          </div>
          )}
        </section>
        )}
      </div>
    </>
  );
}
