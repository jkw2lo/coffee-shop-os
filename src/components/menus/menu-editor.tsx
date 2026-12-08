"use client";

import { formatMoney } from "@/core/money";
import { ArrowDown, ArrowUp, Monitor, Plus, Star, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { Season } from "@/db/schema";
import { createMenuBoardFor } from "@/lib/brand/actions";
import { addMenuItems, deleteMenu, moveMenuItem, removeMenuItem, setItemAvailable, updateMenu, updateMenuItem } from "@/lib/menus/actions";
import type { MenuItemRow } from "@/lib/menus/queries";
import type { MenuStatus } from "@/core/menus/seasons";
import { SEASON_LABELS } from "@/core/menus/seasons";

type Menu = {
  id: string;
  name: string;
  season: Season;
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
  notes: string;
  status: MenuStatus;
  items: MenuItemRow[];
};

const money = (n: number | null) => (n == null ? "" : formatMoney(n));

export function MenuEditor({
  menu,
  recipes,
  canEdit,
  canToggle,
  canDesign,
}: {
  menu: Menu;
  recipes: { id: string; name: string; category: string }[];
  canEdit: boolean;
  canToggle: boolean;
  canDesign: boolean;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string } | void>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (res && !res.ok) setError(res.error ?? "Something went wrong.");
    });

  const [details, setDetails] = useState({
    name: menu.name,
    startsOn: menu.startsOn ?? "",
    endsOn: menu.endsOn ?? "",
    active: menu.active,
  });
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const onMenu = new Set(menu.items.map((i) => i.recipeId));
  const candidates = recipes.filter((r) => !onMenu.has(r.id) && r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const statusLabel = { live: t("On now"), upcoming: t("Coming up"), ended: t("Ended"), off: t("Off") }[menu.status];

  return (
    <div className="space-y-6">
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      <Card className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={menu.status === "live" ? "green" : menu.status === "upcoming" ? "blue" : "neutral"}>{statusLabel}</Badge>
          <span className="text-sm text-stone-500">{t(SEASON_LABELS[menu.season])}</span>
          {canDesign && (
            <Button size="sm" variant="ghost" className="ml-auto" disabled={pending} onClick={() => run(() => createMenuBoardFor(menu.id))}>
              <Monitor className="size-4" /> {t("Make a menu board")}
            </Button>
          )}
        </div>
        {canEdit ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">{t("Name")}</span>
                <input className={inputClass} value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">{t("Starts")}</span>
                <input type="date" className={inputClass} value={details.startsOn} onChange={(e) => setDetails({ ...details, startsOn: e.target.value })} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">{t("Ends")}</span>
                <input type="date" className={inputClass} value={details.endsOn} onChange={(e) => setDetails({ ...details, endsOn: e.target.value })} />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input type="checkbox" className="size-5 accent-brand-800" checked={details.active} onChange={(e) => setDetails({ ...details, active: e.target.checked })} />
                {t("Menu is switched on")}
              </label>
              <span className="ml-auto flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirm(t("Delete this menu? The recipes stay; only the menu goes.")))
                      startTransition(async () => {
                        await deleteMenu(menu.id);
                      });
                  }}
                >
                  <Trash2 className="size-4" /> {t("Delete")}
                </Button>
                <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => updateMenu(menu.id, { ...details, season: menu.season, notes: menu.notes }))}>
                  {t("Save")}
                </Button>
              </span>
            </div>
          </>
        ) : null}
      </Card>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-stone-900">{t(menu.items.length === 1 ? "{n} item" : "{n} items", { n: menu.items.length })}</h2>
          {canEdit && (
            <Button size="sm" onClick={() => setPicking((p) => !p)}>
              <Plus className="size-4" /> {t("Add recipes")}
            </Button>
          )}
        </div>
        {picking && (
          <Card className="mb-4 p-4">
            <input className={cn(inputClass, "mb-3")} placeholder={t("Search recipes")} value={q} onChange={(e) => setQ(e.target.value)} />
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {candidates.map((r) => (
                <li key={r.id}>
                  <label className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-stone-50">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand-800"
                      checked={chosen.has(r.id)}
                      onChange={() => setChosen((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })}
                    />
                    <span className="flex-1 text-stone-900">{r.name}</span>
                    <span className="text-xs text-stone-400">{r.category}</span>
                  </label>
                </li>
              ))}
              {candidates.length === 0 && <li className="px-2 py-3 text-sm text-stone-500">{t("No recipes match")}</li>}
            </ul>
            <div className="mt-3 flex justify-end">
              <Button
                variant="primary"
                disabled={pending || chosen.size === 0}
                onClick={() =>
                  run(async () => {
                    const res = await addMenuItems(menu.id, [...chosen]);
                    if (res.ok) {
                      setChosen(new Set());
                      setPicking(false);
                    }
                    return res;
                  })
                }
              >
                {t(chosen.size === 1 ? "Add {n} recipe" : "Add {n} recipes", { n: chosen.size })}
              </Button>
            </div>
          </Card>
        )}
        <Card className="divide-y divide-stone-100">
          {menu.items.length === 0 && <p className="px-4 py-6 text-sm text-stone-500">{t("Nothing on this menu yet.")}</p>}
          {menu.items.map((item, i) => (
            <ItemRow
              key={item.id}
              item={item}
              first={i === 0}
              last={i === menu.items.length - 1}
              canEdit={canEdit}
              canToggle={canToggle}
              run={run}
            />
          ))}
        </Card>
        <p className="mt-2 text-xs text-stone-500">{t("The board name is what customers see. Staff still see the recipe name in recipes and bar mode.")}</p>
      </section>
    </div>
  );
}

function ItemRow({
  item,
  first,
  last,
  canEdit,
  canToggle,
  run,
}: {
  item: MenuItemRow;
  first: boolean;
  last: boolean;
  canEdit: boolean;
  canToggle: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string } | void>) => void;
}) {
  const t = useT();
  const [d, setD] = useState({ displayName: item.displayName, description: item.description, section: item.section, featured: item.featured, available: item.available });
  const save = (patch: Partial<typeof d>) => {
    const next = { ...d, ...patch };
    setD(next);
    run(() => updateMenuItem(item.id, next));
  };
  return (
    <div className={cn("space-y-2 px-4 py-3", !d.available && "bg-stone-50")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className={cn("font-medium text-stone-900", !d.available && "text-stone-400 line-through")}>{d.displayName || item.recipeName}</span>
          {d.displayName && <span className="ml-2 text-xs text-stone-400">{t("Recipe: {name}", { name: item.recipeName })}</span>}
          <span className="block text-xs text-stone-500">{item.prices.map((p) => `${p.name} ${money(p.price)}`).join(" · ")}</span>
        </span>
        {canToggle && (
          <Button
            size="sm"
            variant={d.available ? "ghost" : "secondary"}
            onClick={() => {
              const available = !d.available;
              setD({ ...d, available });
              run(() => setItemAvailable(item.id, available));
            }}
          >
            {d.available ? t("Mark sold out") : t("Back on")}
          </Button>
        )}
        {canEdit && (
          <>
            <button type="button" aria-label={t("Feature on the board")} aria-pressed={d.featured} onClick={() => save({ featured: !d.featured })} className={cn("rounded-md p-1.5", d.featured ? "text-amber-500" : "text-stone-300 hover:text-stone-500")}>
              <Star className="size-5" fill={d.featured ? "currentColor" : "none"} />
            </button>
            <button type="button" aria-label={t("Move up")} disabled={first} onClick={() => run(() => moveMenuItem(item.id, -1))} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30">
              <ArrowUp className="size-4" />
            </button>
            <button type="button" aria-label={t("Move down")} disabled={last} onClick={() => run(() => moveMenuItem(item.id, 1))} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30">
              <ArrowDown className="size-4" />
            </button>
            <button type="button" aria-label={t("Remove from menu")} onClick={() => run(() => removeMenuItem(item.id))} className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700">
              <Trash2 className="size-4" />
            </button>
          </>
        )}
      </div>
      {canEdit && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input className={inputClass} aria-label={t("Board name")} placeholder={t("Board name (default: {name})", { name: item.recipeName })} defaultValue={d.displayName} onBlur={(e) => e.target.value !== d.displayName && save({ displayName: e.target.value })} />
          <input className={inputClass} aria-label={t("Board description")} placeholder={t("Short description for customers")} defaultValue={d.description} onBlur={(e) => e.target.value !== d.description && save({ description: e.target.value })} />
          <input className={inputClass} aria-label={t("Section")} placeholder={t("Section (default: {category})", { category: item.recipeCategory || t("Other") })} defaultValue={d.section} onBlur={(e) => e.target.value !== d.section && save({ section: e.target.value })} />
        </div>
      )}
    </div>
  );
}
