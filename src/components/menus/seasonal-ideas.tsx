"use client";

import { formatMoney } from "@/core/money";
import { Check, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { addSeasonalIdea } from "@/lib/menus/actions";

type Idea = { name: string; blurb: string; prices: (number | null)[] };

/** Seasonal drinks to try, added as a recipe and straight onto a menu in one tap. */
export function SeasonalIdeas({
  seasonLabel,
  ideas,
  menus,
  defaultMenuId,
  existing,
}: {
  seasonLabel: string;
  ideas: Idea[];
  menus: { id: string; name: string }[];
  defaultMenuId: string | null;
  existing: string[];
}) {
  const t = useT();
  const [menuId, setMenuId] = useState(defaultMenuId ?? menus[0]?.id ?? "");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const have = new Set(existing.map((n) => n.toLowerCase()));

  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Sparkles className="size-5 text-brand-700" />
        <h2 className="flex-1 font-semibold text-stone-900">{t("Seasonal ideas for {season}", { season: seasonLabel })}</h2>
        {menus.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            {t("Add to")}
            <select className={cn(inputClass, "w-48!")} value={menuId} onChange={(e) => setMenuId(e.target.value)}>
              {menus.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {menus.length === 0 && <p className="mb-3 text-sm text-stone-500">{t("Create a menu first, then add ideas to it.")}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ideas.map((idea) => {
          const done = added.has(idea.name) || have.has(idea.name.toLowerCase()) || have.has(t(idea.name).toLowerCase());
          return (
            <div key={idea.name} className="flex flex-col rounded-xl bg-brand-50/60 p-3 ring-1 ring-brand-100">
              <p className="font-medium text-stone-900">{t(idea.name)}</p>
              <p className="text-sm text-stone-600">{t(idea.blurb)}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="text-xs text-stone-500">
                  {idea.prices.filter((p) => p !== null).map((p) => formatMoney(p)).join(" · ")}
                </span>
                {done && !added.has(idea.name) ? (
                  <Badge>{t("Already a recipe")}</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant={added.has(idea.name) ? "secondary" : "primary"}
                    disabled={!menuId || busy !== null || added.has(idea.name)}
                    onClick={() => {
                      setBusy(idea.name);
                      setError(null);
                      startTransition(async () => {
                        const res = await addSeasonalIdea(menuId, idea.name);
                        setBusy(null);
                        if (res.ok) setAdded((s) => new Set(s).add(idea.name));
                        else setError(res.error);
                      });
                    }}
                  >
                    {added.has(idea.name) ? <><Check className="size-4" /> {t("Added")}</> : busy === idea.name ? t("Adding…") : t("Add to menu")}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{t(error)}</p>}
      <p className="mt-3 text-xs text-stone-500">{t("Each idea comes with typical amounts, steps and any syrup it needs. Adjust them to your taste afterwards.")}</p>
    </Card>
  );
}
