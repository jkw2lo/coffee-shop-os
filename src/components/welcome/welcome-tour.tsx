"use client";

import { Tr } from "@/components/tr";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardCheck,
  Coffee,
  Database,
  GraduationCap,
  Package,
  Palette,
  Sprout,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LanguagePicker } from "@/components/language-picker";
import { Button, cn, LinkButton } from "@/components/ui";
import { useT } from "@/i18n/client";
import { saveFeatures, startGradual } from "@/lib/feature-actions";
import { FEATURE_IDS, FEATURES, type FeatureId } from "@/core/features";

type Slide = {
  icon: LucideIcon;
  title: string;
  /** Feature the slide is about; recipes have none because they're always on. */
  feature?: FeatureId;
  what: string;
  points: string[];
  goodFor: string;
  skipIf?: string;
};

export function WelcomeTour({
  name,
  enabled,
  canChoose,
}: {
  name: string;
  enabled: FeatureId[];
  canChoose: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Set<FeatureId>>(new Set(enabled));
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const slides: Slide[] = [
    {
      icon: BookOpen,
      title: t("Recipes & bar mode"),
      what: t("Every drink, food item and batch recipe in one place, with sizes, steps and photos."),
      points: [
        t("Bar mode shows big, easy-to-read recipes on the bar tablet."),
        t("Allergens add up automatically from the ingredients."),
        t("Change a recipe and the team can be asked to read the update."),
      ],
      goodFor: t("Every shop. This part is always on."),
    },
    {
      icon: ClipboardCheck,
      title: t("Daily checklists & logs"),
      feature: "checklists",
      what: t("Opening, closing and cleaning lists that staff tick off on the tablet."),
      points: [
        t("Fridge temperatures and sanitizer readings are logged for the health inspector."),
        t("Today shows what's due and what's late."),
        t("Every tick shows who did it and when."),
      ],
      goodFor: t("Shops that still use paper lists on the wall."),
      skipIf: t("You already run checklists in another app you like."),
    },
    {
      icon: BookOpen,
      title: t("Procedures (SOPs)"),
      feature: "procedures",
      what: t("Step-by-step how-tos: dialing in espresso, closing the till, cleaning the grinder."),
      points: [
        t("Steps can have photos, tips and warnings."),
        t("Every change is kept, so you can see what changed and when."),
        t("Staff confirm they've read important updates."),
      ],
      goodFor: t("Keeping everyone doing things the same way."),
      skipIf: t("Your procedures already live in a binder or document that works."),
    },
    {
      icon: GraduationCap,
      title: t("Training"),
      feature: "training",
      what: t("Training paths for new hires, built from your recipes and procedures."),
      points: [
        t("Trainees work through steps; a lead signs off hands-on skills."),
        t("A skills matrix shows who can do what."),
      ],
      goodFor: t("Shops that hire often or have more than a few staff."),
      skipIf: t("A small, stable team that already knows the ropes."),
    },
    {
      icon: Wrench,
      title: t("Equipment & permits"),
      feature: "upkeep",
      what: t("Each machine with its serial number, warranty and maintenance schedule."),
      points: [
        t("Reminders before backflushing, filter changes or servicing are due."),
        t("Permits, licences, insurance and food handler cards with renewal dates."),
      ],
      goodFor: t("Never missing a renewal or a service."),
      skipIf: t("Your landlord or a service company handles all of this."),
    },
    {
      icon: Truck,
      title: t("Vendors & recipe costs"),
      feature: "vendors",
      what: t("Your suppliers, their reps and the prices you pay."),
      points: [
        t("Every recipe shows its cost per cup and margin, through syrups and other batches."),
        t("See which drinks make money and which need a new price."),
      ],
      goodFor: t("Knowing your food cost without a spreadsheet."),
      skipIf: t("You don't want to track prices yet."),
    },
    {
      icon: Package,
      title: t("Inventory & ordering"),
      feature: "inventory",
      what: t("Stock counts on the tablet, par levels and suggested orders."),
      points: [
        t("Today reminds you which vendor to order from and by when."),
        t("Receive deliveries against the order and log waste with a reason."),
      ],
      goodFor: t("Running out less and throwing away less."),
      skipIf: t("You already use an inventory system you like."),
    },
    {
      icon: CalendarDays,
      title: t("Sales & reports"),
      feature: "sales",
      what: t("Import your POS sales to see food cost %, top sellers and where stock went."),
      points: [
        t("Works with a CSV export from Square, Toast, Clover and others."),
        t("The variance report compares what you sold with what you used."),
      ],
      goodFor: t("Owners who want numbers without building reports."),
      skipIf: t("Your POS reports already give you what you need."),
    },
    {
      icon: Palette,
      title: t("Brand studio"),
      feature: "brand",
      what: t("Your logo, colours and fonts, and designs that use them."),
      points: [
        t("Cups, bags, napkins, business cards, menu boards and promo posters."),
        t("Menu boards pull prices straight from your recipes."),
      ],
      goodFor: t("New shops, or anyone without a designer on call."),
      skipIf: t("A designer already looks after your brand."),
    },
    {
      icon: Database,
      title: t("Your data is yours"),
      what: t("See the raw data behind every screen, download it, and print it."),
      points: [
        t("Download any table as a spreadsheet."),
        t("Print a recipe binder, procedures binder or food safety logs."),
        t("Owners can download a full backup at any time."),
      ],
      goodFor: t("Accountants, inspectors, and peace of mind."),
    },
  ];

  const last = slides.length;
  const onFinal = i === last;
  const slide = slides[i];

  const toggle = (f: FeatureId) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return next;
    });

  function finish(kind: "picked" | "gradual") {
    setError(null);
    startTransition(async () => {
      const res = kind === "gradual" ? await startGradual() : await saveFeatures(FEATURE_IDS.filter((f) => picked.has(f)));
      if (res.ok) router.push("/start");
      else setError(res.error);
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500">
          {onFinal ? t("Your choices") : t("{n} of {total}", { n: i + 1, total: last })}
        </p>
        <LanguagePicker />
      </div>

      <div className="mb-6 flex gap-1" aria-hidden>
        {Array.from({ length: last + 1 }, (_, k) => (
          <button
            key={k}
            type="button"
            tabIndex={-1}
            onClick={() => setI(k)}
            className={cn("h-1.5 flex-1 rounded-full", k <= i ? "bg-brand-700" : "bg-stone-200")}
          />
        ))}
      </div>

      {i === 0 && (
        <div className="mb-6 rounded-2xl bg-brand-950 p-6 text-white sm:p-8">
          <Coffee className="mb-3 size-8 text-brand-300" />
          <h1 className="text-2xl font-semibold sm:text-3xl">{t("Welcome, {name}", { name: name.split(" ")[0] })}</h1>
          <p className="mt-2 max-w-xl text-brand-100/80">
            {t("Shop OS keeps the whole coffee shop in one place, from the recipe on the bar to Friday's milk order. Here's a quick look at each part, so you can decide what to use.")}
          </p>
        </div>
      )}

      {!onFinal ? (
        <div className="rounded-2xl bg-white p-6 ring-1 ring-stone-200 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
              <slide.icon className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold text-stone-900">{slide.title}</h2>
              <p className="mt-1 text-stone-700">{slide.what}</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2">
            {slide.points.map((p) => (
              <li key={p} className="flex gap-2 text-stone-700">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {p}
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-emerald-50 px-3 py-2">
              <dt className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">{t("Good for")}</dt>
              <dd className="text-sm text-emerald-950">{slide.goodFor}</dd>
            </div>
            {slide.skipIf && (
              <div className="rounded-lg bg-stone-50 px-3 py-2">
                <dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{t("Skip it if")}</dt>
                <dd className="text-sm text-stone-700">{slide.skipIf}</dd>
              </div>
            )}
          </dl>
          {slide.feature && (
            <div className="mt-5 border-t border-stone-100 pt-4">
              {canChoose ? (
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand-800"
                    checked={picked.has(slide.feature)}
                    onChange={() => toggle(slide.feature!)}
                  />
                  <span className="font-medium text-stone-900">{t("We want to use this")}</span>
                </label>
              ) : (
                <p className="text-sm text-stone-500">
                  {enabled.includes(slide.feature) ? t("Your shop uses this.") : t("Your shop doesn't use this yet.")}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-stone-200 sm:p-8">
            <h2 className="text-xl font-semibold text-stone-900">
              {canChoose ? t("Here's what you picked") : t("That's the tour")}
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              <li className="flex items-center gap-2 text-stone-800">
                <Check className="size-4 text-emerald-600" /> {t("Recipes & bar mode")}
              </li>
              {FEATURE_IDS.map((f) => {
                const on = canChoose ? picked.has(f) : enabled.includes(f);
                return (
                  <li key={f} className={cn("flex items-center gap-2", on ? "text-stone-800" : "text-stone-400 line-through")}>
                    {on ? <Check className="size-4 text-emerald-600" /> : <span className="size-4" />}
                    {t(FEATURES[f].label)}
                  </li>
                );
              })}
            </ul>
            {canChoose && (
              <p className="mt-4 text-sm text-stone-500">{t("You can change this any time in Settings → Features.")}</p>
            )}
          </div>
          {canChoose && (
            <div className="flex gap-4 rounded-2xl bg-brand-50 p-5 ring-1 ring-brand-200">
              <Sprout className="size-6 shrink-0 text-brand-700" />
              <div className="flex-1">
                <p className="font-semibold text-stone-900">{t("Not sure? Start step by step")}</p>
                <p className="mt-1 text-sm text-stone-600">
                  {t("Begin with just recipes. As you get comfortable, Today suggests the next feature to try, and you decide when to turn it on.")}
                </p>
                <Button className="mt-3" size="sm" disabled={pending} onClick={() => finish("gradual")}>
                  {t("Start step by step")}
                </Button>
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="ghost" disabled={i === 0} onClick={() => setI((k) => k - 1)}>
          <ArrowLeft className="size-4" /> {t("Back")}
        </Button>
        {!onFinal ? (
          <Button variant="primary" onClick={() => setI((k) => k + 1)}>
            {t("Next")} <ArrowRight className="size-4" />
          </Button>
        ) : canChoose ? (
          <Button variant="primary" disabled={pending} onClick={() => finish("picked")}>
            {pending ? t("Saving…") : t("Use these and continue")} <ArrowRight className="size-4" />
          </Button>
        ) : (
          <LinkButton href="/" variant="primary">
            {t("Go to Today")} <ArrowRight className="size-4" />
          </LinkButton>
        )}
      </div>
    </div>
  );
}
