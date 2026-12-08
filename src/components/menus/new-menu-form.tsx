"use client";

import { useState, useTransition } from "react";
import { Button, Card, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { SEASONS, type Season } from "@/db/schema";
import { createMenu } from "@/lib/menus/actions";
import { SEASON_LABELS, seasonDates, type Hemisphere, type WeatherSeason } from "@/core/menus/seasons";

export function NewMenuForm({ today, hemisphere, suggested }: { today: string; hemisphere: Hemisphere; suggested: WeatherSeason }) {
  const t = useT();
  const initial = seasonDates(suggested, today, hemisphere);
  const [name, setName] = useState(`${t(SEASON_LABELS[suggested])} ${initial.startsOn.slice(0, 4)}`);
  const [season, setSeason] = useState<Season>(suggested);
  const [startsOn, setStartsOn] = useState(initial.startsOn);
  const [endsOn, setEndsOn] = useState(initial.endsOn);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const pickSeason = (s: Season) => {
    setSeason(s);
    if (s === "all-year" || s === "custom") {
      setStartsOn("");
      setEndsOn("");
      if (s === "all-year") setName(t("All-day menu"));
      return;
    }
    const d = seasonDates(s, today, hemisphere);
    setStartsOn(d.startsOn);
    setEndsOn(d.endsOn);
    setName(`${t(SEASON_LABELS[s])} ${d.startsOn.slice(0, 4)}`);
  };

  return (
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold text-stone-900">{t("New menu")}</h2>
      <div className="flex flex-wrap gap-1.5">
        {SEASONS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={season === s}
            onClick={() => pickSeason(s)}
            className={
              season === s
                ? "rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-medium text-white touch:py-2"
                : "rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-stone-700 ring-1 ring-stone-300 ring-inset hover:bg-stone-50 touch:py-2"
            }
          >
            {t(SEASON_LABELS[s])}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm sm:col-span-1">
          <span className="mb-1 block font-medium text-stone-700">{t("Name")}</span>
          <input className={inputClass} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Starts")}</span>
          <input type="date" className={inputClass} value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Ends")}</span>
          <input type="date" className={inputClass} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </label>
      </div>
      <p className="text-xs text-stone-500">{t("Leave the dates empty for a menu that's always on. With dates, it goes live and ends by itself.")}</p>
      {error && <p className="text-sm text-red-600">{t(error)}</p>}
      <div className="flex justify-end">
        <Button
          variant="primary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const res = await createMenu({ name, season, startsOn, endsOn, active: true, notes: "" });
              if (res && !res.ok) setError(res.error);
            })
          }
        >
          {pending ? t("Creating…") : t("Create menu")}
        </Button>
      </div>
    </Card>
  );
}
