"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui";
import { formatAmount } from "@/core/recipes/format";
import { StepPhoto } from "@/components/step-photo";
import type { RecipeDetail } from "@/core/recipes/types";

type Nav = { id: string; name: string } | null;

export function BarRecipe({
  recipe,
  prev,
  next,
  position,
}: {
  recipe: RecipeDetail;
  prev: Nav;
  next: Nav;
  position: { index: number; total: number } | null;
}) {
  const tr = useT();
  const router = useRouter();
  const [variantId, setVariantId] = useState(recipe.variants[0]?.id ?? "");
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const hasSizes =
    recipe.variants.length > 1 || recipe.variants[0]?.name !== "Standard";
  const rows = recipe.components.filter(
    (c) => c.amounts[variantId] !== undefined && c.category !== "packaging",
  );
  const packaging = recipe.components.filter(
    (c) => c.amounts[variantId] !== undefined && c.category === "packaging",
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && prev) router.push(`/bar/${prev.id}`);
      if (e.key === "ArrowRight" && next) router.push(`/bar/${next.id}`);
      if (e.key === "Escape") router.push("/bar");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router]);

  return (
    <div
      className="flex min-h-dvh flex-col"
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchStart.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        if (dx > 0 && prev) router.push(`/bar/${prev.id}`);
        if (dx < 0 && next) router.push(`/bar/${next.id}`);
      }}
    >
      <header className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-8">
        <Link
          href="/bar"
          className="flex h-12 items-center gap-2 rounded-xl bg-white/10 px-4 text-lg font-medium text-white hover:bg-white/15"
        >
          <LayoutGrid className="size-5" />{" "}<Tr text={"All"} /></Link>
        {position && (
          <span className="text-lg text-brand-200/60 tabular-nums">
            {position.index} / {position.total}
          </span>
        )}
      </header>

      <main className="flex-1 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-lg text-brand-300/80">{recipe.category}</p>
          <h1 className="text-4xl leading-tight font-bold tracking-tight text-white sm:text-6xl">
            {recipe.name}
          </h1>
          {recipe.allergens.length > 0 && (
            <p className="mt-3 text-xl font-medium text-red-300"><Tr text={"Contains:"} />{" "}{recipe.allergens.map((a) => tr(a)).join(tr(", "))}
            </p>
          )}

          {hasSizes && (
            <div className="mt-6 flex flex-wrap gap-3" role="tablist" aria-label={tr("Size")}>
              {recipe.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={variantId === v.id}
                  onClick={() => setVariantId(v.id)}
                  className={cn(
                    "h-16 min-w-32 rounded-2xl px-6 text-2xl font-semibold",
                    variantId === v.id
                      ? "bg-brand-300 text-brand-950"
                      : "bg-white/10 text-brand-50 hover:bg-white/15",
                  )}
                >
                  {v.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-8 grid gap-8 lg:grid-cols-5">
            <section className="lg:col-span-2">
              <ul className="divide-y divide-white/10 rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
                {rows.map((c) => (
                  <li key={c.id} className="px-5 py-4">
                    <span className="block font-mono text-3xl font-semibold text-white tabular-nums">
                      {formatAmount(c.amounts[variantId], c.unit)}
                    </span>
                    <span className="block text-xl text-brand-100">{c.name}</span>
                    {c.note && (
                      <span className="block text-base text-brand-200/60">{c.note}</span>
                    )}
                  </li>
                ))}
                {rows.length === 0 && (
                  <li className="px-5 py-4 text-xl text-brand-200/60"><Tr text={"No ingredients listed."} /></li>
                )}
              </ul>
              {packaging.length > 0 && (
                <p className="mt-3 px-1 text-lg text-brand-200/70">
                  {packaging.map((p) => p.name).join(" · ")}
                </p>
              )}
            </section>

            <section className="lg:col-span-3">
              <ol className="space-y-4">
                {recipe.steps.map((s, i) => (
                  <li key={s.id} className="flex gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-300 text-xl font-bold text-brand-950">
                      {i + 1}
                    </span>
                    <div className="pt-1">
                      <p className="text-2xl leading-snug text-brand-50">{s.text}</p>
                      {s.photo && <StepPhoto name={s.photo} alt={tr("Step {n}", { n: i + 1 })} large />}
                    </div>
                  </li>
                ))}
              </ol>
              {recipe.notes && (
                <p className="mt-6 rounded-2xl bg-amber-300/10 px-5 py-4 text-xl leading-snug text-amber-100 ring-1 ring-amber-300/20">
                  {recipe.notes}
                </p>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="sticky bottom-0 grid grid-cols-2 gap-3 bg-brand-950/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-8">
        <NavButton target={prev} dir="prev" />
        <NavButton target={next} dir="next" />
      </footer>
    </div>
  );
}

function NavButton({ target, dir }: { target: Nav; dir: "prev" | "next" }) {
  const cls =
    "flex h-16 items-center gap-3 rounded-2xl px-5 text-xl font-semibold min-w-0";
  if (!target) return <span className={cn(cls, "bg-white/[0.03]")} />;
  return (
    <Link
      href={`/bar/${target.id}`}
      className={cn(
        cls,
        "bg-white/10 text-white hover:bg-white/15 active:bg-white/20",
        dir === "next" && "justify-end text-right",
      )}
    >
      {dir === "prev" && <ChevronLeft className="size-7 shrink-0" />}
      <span className="truncate">{target.name}</span>
      {dir === "next" && <ChevronRight className="size-7 shrink-0" />}
    </Link>
  );
}
