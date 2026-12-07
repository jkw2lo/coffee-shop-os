import { InfoTip } from "@/components/info-tip";
import { ArrowRight, BookOpen, MonitorPlay, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { TodayLowStock, TodayOrders } from "@/components/today-stock";
import { TodayUpkeep } from "@/components/equipment/today-upkeep";
import { TodayReads } from "@/components/training/today-reads";
import { SetupBanner } from "@/components/setup/setup-banner";
import { Badge, Card, PageHeader, Skeleton } from "@/components/ui";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import { getRecipeList } from "@/lib/recipes/queries";
import { getFeatures } from "@/lib/feature-settings";
import { getCurrentUser } from "@/lib/session";

function shortDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function TodayPage({ searchParams }: PageProps<"/">) {
  const [user, { denied }, { on }] = await Promise.all([getCurrentUser(), searchParams, getFeatures()]);
  const recipes = user.can.viewRecipes ? await getRecipeList() : [];
  const active = recipes.filter((r) => r.status !== "archived");
  const recent = [...active].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const drafts = active.filter((r) => r.status === "draft").length;
  const sideColumn = on.inventory || (user.can.viewPlaybook && on.upkeep);

  return (
    <>
      <PageHeader title="Today" info={<InfoTip id="today" />} description={`Hi ${user.name.split(" ")[0]}. Here's what needs doing now.`} />

      {denied && (
        <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Your role can&apos;t open that page. Ask the owner if you need access.
        </p>
      )}

      {user.can.editRecipes && (
        <Suspense fallback={null}>
          <SetupBanner />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <TodayReads />
      </Suspense>

      {user.can.viewPlaybook && on.checklists && (
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 font-semibold text-stone-900">Checklists <InfoTip id="today.checklists" /></h2>
          <Link
            href="/playbook"
            className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
          >
            Playbook <ArrowRight className="size-4" />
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
            <span className="block font-semibold">{user.canEditRecipes ? "New recipe" : "Recipes"}</span>
            <span className="block text-sm text-brand-100/80">
              {user.canEditRecipes ? "Drink, food or batch" : "Look up any drink or batch"}
            </span>
          </span>
        </Link>
        <Link
          href="/bar"
          className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50"
        >
          <MonitorPlay className="size-6 shrink-0 text-brand-700" />
          <span>
            <span className="block font-semibold">Bar mode</span>
            <span className="block text-sm text-stone-500">Big text for the bar tablet</span>
          </span>
        </Link>
        <Link
          href="/recipes"
          className="flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:bg-stone-50"
        >
          <BookOpen className="size-6 shrink-0 text-brand-700" />
          <span>
            <span className="block font-semibold">{active.length} recipes</span>
            <span className="block text-sm text-stone-500">
              {drafts ? `${drafts} draft${drafts > 1 ? "s" : ""} to finish` : "All published"}
            </span>
          </span>
        </Link>
      </div>

      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {user.can.viewRecipes && (
        <section className={sideColumn ? "lg:col-span-3" : "lg:col-span-5"}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-stone-900">Recently updated recipes</h2>
            <Link
              href="/recipes"
              className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
            >
              All recipes <ArrowRight className="size-4" />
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
                    {RECIPE_TYPE_LABELS[r.type]}
                    {r.category && ` · ${r.category}`}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-stone-500">
                  {r.status === "draft" && <Badge tone="amber">Draft</Badge>}
                  {shortDate(r.updatedAt)}
                </span>
              </Link>
            ))}
            {recent.length === 0 && (
              <p className="px-4 py-6 text-sm text-stone-500">No recipes yet.</p>
            )}
          </Card>
        </section>
        )}

        {sideColumn && (
        <section className="space-y-6 lg:col-span-2">
          {on.inventory && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-semibold text-stone-900">Orders due <InfoTip id="today.orders" /></h2>
              <Link
                href="/stock/orders"
                className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
              >
                Orders <ArrowRight className="size-4" />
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
                <h2 className="flex items-center gap-1.5 font-semibold text-stone-900">Maintenance & renewals <InfoTip id="today.upkeep" /></h2>
                <Link
                  href="/playbook/equipment"
                  className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
                >
                  Equipment <ArrowRight className="size-4" />
                </Link>
              </div>
              <Suspense fallback={<Skeleton className="h-24" />}>
                <TodayUpkeep />
              </Suspense>
            </div>
          )}
          {on.inventory && (
          <div>
            <h2 className="mb-3 flex items-center gap-1.5 font-semibold text-stone-900">Low stock <InfoTip id="today.lowStock" /></h2>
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
