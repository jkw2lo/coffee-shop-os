import { ArrowRight, BookOpen, MonitorPlay, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { TodayChecklists } from "@/components/playbook/today-checklists";
import { TodayLowStock, TodayOrders } from "@/components/today-stock";
import { Badge, Card, PageHeader, Skeleton } from "@/components/ui";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import { getRecipeList } from "@/lib/recipes/queries";

function shortDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function TodayPage() {
  const recipes = await getRecipeList();
  const active = recipes.filter((r) => r.status !== "archived");
  const recent = [...active].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const drafts = active.filter((r) => r.status === "draft").length;

  return (
    <>
      <PageHeader title="Today" description="What needs doing now." />

      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-stone-900">Checklists</h2>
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

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/recipes/new"
          className="flex items-center gap-3 rounded-xl bg-brand-800 p-4 text-white shadow-sm hover:bg-brand-900"
        >
          <Plus className="size-6 shrink-0" />
          <span>
            <span className="block font-semibold">New recipe</span>
            <span className="block text-sm text-brand-100/80">Drink, food or batch</span>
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

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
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

        <section className="space-y-6 lg:col-span-2">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-stone-900">Orders due</h2>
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
          <div>
            <h2 className="mb-3 font-semibold text-stone-900">Low stock</h2>
            <Suspense fallback={<Skeleton className="h-32" />}>
              <TodayLowStock />
            </Suspense>
          </div>
        </section>
      </div>
    </>
  );
}
