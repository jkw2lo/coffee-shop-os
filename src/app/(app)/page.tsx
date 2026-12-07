import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  MonitorPlay,
  Package,
  Plus,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { Badge, Card, PageHeader } from "@/components/ui";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import { getRecipeList } from "@/lib/recipes/queries";

const UPCOMING = [
  {
    icon: ClipboardCheck,
    title: "Checklists due",
    body: "Opening, mid-day and closing checklists with sign-off.",
    section: "Playbook",
  },
  {
    icon: Truck,
    title: "Orders due",
    body: "Vendors whose cutoff is today, with a draft order ready.",
    section: "Stock",
  },
  {
    icon: Package,
    title: "Low stock",
    body: "Items under par, sorted by how soon they run out.",
    section: "Stock",
  },
];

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
      <PageHeader
        title="Today"
        description="What needs doing now. More of this screen fills in as each section is built."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/recipes/new"
          className="group flex items-center gap-3 rounded-xl bg-brand-800 p-4 text-white shadow-sm hover:bg-brand-900"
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

        <section className="lg:col-span-2">
          <h2 className="mb-3 font-semibold text-stone-900">Coming to this screen</h2>
          <div className="space-y-3">
            {UPCOMING.map((u) => (
              <Card key={u.title} className="flex gap-3 p-4">
                <u.icon className="mt-0.5 size-5 shrink-0 text-stone-400" />
                <div>
                  <p className="font-medium text-stone-700">{u.title}</p>
                  <p className="text-sm text-stone-500">{u.body}</p>
                  <p className="mt-1 text-xs text-stone-400">Arrives with {u.section}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
