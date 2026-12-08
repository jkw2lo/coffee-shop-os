"use client";

import { formatMoney } from "@/core/money";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { ArrowDown, ArrowUp, Check, Copy, Download, ImageUp, Printer, Trash2, X } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { Button, Card, cn, inputClass } from "@/components/ui";
import type { DesignKind } from "@/db/schema";
import { deleteDesign, duplicateDesign, saveDesign } from "@/lib/brand/actions";
import { DESIGN_INFO, PATTERNS, viewsFor, type AnyDesignData, type DesignData, type MenuRecipe } from "@/core/brand/designs";
import type { BrandKit } from "@/core/brand/kit";
import type { MascotSettings } from "@/core/mascot";
import { ColorPick, Segmented, TextInput, Toggle } from "./controls";
import { DesignArt } from "./design-art";
import { downloadPng, downloadSvg, printSvgs, safeFilename } from "./export";
import { uploadBrandImage } from "./upload";

const PATTERN_OPTIONS = PATTERNS.map((p) => ({ value: p, label: p === "none" ? "None" : p[0].toUpperCase() + p.slice(1) }));

type Props = {
  id: string;
  kind: DesignKind;
  initialName: string;
  initialData: AnyDesignData;
  kit: BrandKit;
  menu: MenuRecipe[];
  boardSources: Record<string, MenuRecipe[]>;
  boardMenus: { id: string; name: string }[];
  mascot: MascotSettings | null;
};

export function DesignEditor({ id, kind, initialName, initialData, kit, menu, boardSources, boardMenus, mascot }: Props) {
  const t = useT();
  const [name, setName] = useState(initialName);
  const [data, setData] = useState<AnyDesignData>(initialData);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const viewRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const views = viewsFor(kind, data);
  const info = DESIGN_INFO[kind];
  const set = (patch: Partial<AnyDesignData>) => {
    setData((d) => ({ ...d, ...patch }) as AnyDesignData);
    setDirty(true);
    setStatus(null);
  };

  const svgOf = (view: string) => viewRefs.current[view]?.querySelector("svg") ?? null;
  const fileBase = (view: string) => safeFilename(kit.name, name, views.length > 1 ? view : "");

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setStatus(null);
    try {
      await fn();
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : "Export failed." });
    } finally {
      setBusy(null);
    }
  }

  function save() {
    startTransition(async () => {
      const res = await saveDesign(id, name, data);
      if (res.ok) {
        setDirty(false);
        setStatus({ ok: true, text: "Saved" });
      } else setStatus({ ok: false, text: res.error });
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label={t("Design name")}
            className={cn(inputClass, "max-w-xs font-medium")}
            value={name}
            maxLength={80}
            onChange={(e) => {
              setName(e.target.value);
              setDirty(true);
            }}
          />
          <Button variant="primary" onClick={save} disabled={pending || !dirty}>
            {pending ? <Tr text={"Saving…"} /> : dirty ? <Tr text={"Save"} /> : <Tr text={"Saved"} />}
          </Button>
          {status && (
            <span className={cn("flex items-center gap-1 text-sm", status.ok ? "text-emerald-700" : "text-red-600")}>
              {status.ok && <Check className="size-4" />}
              <Tr text={status.text} />
            </span>
          )}
          <span className="ml-auto flex gap-1">
            <Button
              size="sm"
              variant="ghost"
              disabled={!!busy}
              onClick={() =>
                run("print", () =>
                  printSvgs(
                    views.flatMap((v) => {
                      const svg = svgOf(v.id);
                      return svg ? [{ svg, width: v.width, height: v.height }] : [];
                    }),
                  ),
                )
              }
            >
              <Printer className="size-4" />{" "}<Tr text={"Print"} /></Button>
            <form action={duplicateDesign.bind(null, id)}>
              <Button size="sm" variant="ghost" type="submit">
                <Copy className="size-4" />{" "}<Tr text={"Duplicate"} /></Button>
            </form>
            <form
              action={deleteDesign.bind(null, id)}
              onSubmit={(e) => {
                if (!confirm(t("Delete \"{name}\"? This can't be undone.", { name }))) e.preventDefault();
              }}
            >
              <Button size="sm" variant="ghost" type="submit" aria-label={t("Delete design")}>
                <Trash2 className="size-4" />
              </Button>
            </form>
          </span>
        </div>

        {views.map((v) => (
          <div key={v.id}>
            <div
              ref={(el) => {
                viewRefs.current[v.id] = el;
              }}
              className="flex justify-center rounded-xl bg-stone-100 p-4 sm:p-8"
            >
              <DesignArt
                kind={kind}
                kit={kit}
                data={data}
                view={v.id}
                menu={menu}
                menus={boardSources}
                mascot={mascot}
                className={cn(
                  "w-full overflow-hidden rounded-md shadow-md [&>svg]:block [&>svg]:h-auto [&>svg]:w-full",
                  v.height > v.width * 1.2 ? "max-w-md" : v.height > v.width ? "max-w-lg" : "max-w-3xl",
                )}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-stone-700">{views.length > 1 ? t(v.label) : <Tr text={"Download"} />}</span>
              <span className="text-stone-400"><Tr text={"{width} × {height}px"} vars={{ width: v.width, height: v.height }} /></span>
              <Button size="sm" disabled={!!busy} onClick={() => run(`png-${v.id}`, async () => {
                const svg = svgOf(v.id);
                if (svg) await downloadPng(svg, v.width, v.height, fileBase(v.id));
              })}>
                <Download className="size-4" /> {busy === `png-${v.id}` ? <Tr text={"Preparing…"} /> : <Tr text={"PNG"} />}
              </Button>
              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => run(`svg-${v.id}`, async () => {
                const svg = svgOf(v.id);
                if (svg) await downloadSvg(svg, v.width, v.height, fileBase(v.id));
              })}><Tr text={"SVG"} /></Button>
            </div>
          </div>
        ))}
        <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-600 ring-1 ring-stone-200">{t(info.printNote)}</p>
      </div>

      <Card className="space-y-5 p-5 lg:sticky lg:top-6 lg:self-start">
        <h2 className="font-semibold text-stone-900"><Tr text={"{label} options"} vars={{ label: t(info.label) }} /></h2>
        <Options kind={kind} data={data} set={set} kit={kit} menu={menu} boardSources={boardSources} boardMenus={boardMenus} hasMascot={!!mascot} />
      </Card>
    </div>
  );
}

function Options({
  kind,
  data,
  set,
  kit,
  menu,
  boardSources,
  boardMenus,
  hasMascot,
}: {
  kind: DesignKind;
  data: AnyDesignData;
  set: (p: Partial<AnyDesignData>) => void;
  kit: BrandKit;
  menu: MenuRecipe[];
  boardSources: Record<string, MenuRecipe[]>;
  boardMenus: { id: string; name: string }[];
  hasMascot: boolean;
}) {
  const t = useT();
  const colors = kit.colors;
  switch (kind) {
    case "cup": {
      const d = data as DesignData<"cup">;
      return (
        <>
          <ColorPick label={t("Cup colour")} value={d.body} options={["primary", "secondary", "accent", "paper", "ink"]} colors={colors} onChange={(body) => set({ body })} />
          <Segmented label={t("Pattern")} value={d.pattern} options={PATTERN_OPTIONS} onChange={(pattern) => set({ pattern })} />
          <Toggle label={t("Kraft sleeve with logo")} checked={d.sleeve} onChange={(sleeve) => set({ sleeve })} />
          <TextInput label={t("Line under the logo")} value={d.line} max={60} onChange={(line) => set({ line })} />
          <Toggle label={t("Show website")} checked={d.showWebsite} onChange={(showWebsite) => set({ showWebsite })} />
        </>
      );
    }
    case "bag": {
      const d = data as DesignData<"bag">;
      return (
        <>
          <ColorPick label={t("Bag")} value={d.paper} options={["kraft", "white", "primary", "secondary"]} colors={colors} onChange={(paper) => set({ paper })} />
          <Segmented label={t("Logo size")} value={d.logoSize} options={[{ value: "large", label: "Large" }, { value: "small", label: "Small" }]} onChange={(logoSize) => set({ logoSize })} />
          <TextInput label={t("Line under the logo")} value={d.line} max={60} onChange={(line) => set({ line })} />
          <Toggle label={t("Show website")} checked={d.showWebsite} onChange={(showWebsite) => set({ showWebsite })} />
          <Toggle label={t("Show Instagram")} checked={d.showInstagram} onChange={(showInstagram) => set({ showInstagram })} />
        </>
      );
    }
    case "napkin": {
      const d = data as DesignData<"napkin">;
      return (
        <>
          <ColorPick label={t("Napkin")} value={d.color} options={["white", "kraft", "paper", "primary", "secondary"]} colors={colors} onChange={(color) => set({ color })} />
          <Segmented label={t("Logo")} value={d.placement} options={[{ value: "corner", label: "In the corner" }, { value: "center", label: "In the middle" }]} onChange={(placement) => set({ placement })} />
          <Segmented label={t("Pattern")} value={d.pattern} options={PATTERN_OPTIONS} onChange={(pattern) => set({ pattern })} />
          <TextInput label={t("Short line")} value={d.line} max={40} placeholder={t("Thanks for stopping by")} onChange={(line) => set({ line })} />
        </>
      );
    }
    case "card": {
      const d = data as DesignData<"card">;
      return (
        <>
          <Segmented label={t("Layout")} value={d.layout} options={[{ value: "classic", label: "Classic" }, { value: "bold", label: "Bold" }, { value: "minimal", label: "Minimal" }]} onChange={(layout) => set({ layout })} />
          <TextInput label={t("Name")} value={d.person} max={60} onChange={(person) => set({ person })} />
          <TextInput label={t("Title")} value={d.title} max={60} onChange={(title) => set({ title })} />
          <TextInput label={t("Phone")} value={d.phone} max={30} onChange={(phone) => set({ phone })} />
          <TextInput label={t("Email")} value={d.email} max={80} onChange={(email) => set({ email })} />
          <TextInput label={t("Website")} value={d.website} max={80} onChange={(website) => set({ website })} />
          <TextInput label={t("Instagram")} value={d.instagram} max={40} onChange={(instagram) => set({ instagram })} />
          <TextInput label={t("Address")} value={d.address} max={120} onChange={(address) => set({ address })} />
          <Button size="sm" variant="ghost" onClick={() => set({ ...kit.contact })}><Tr text={"Fill contact details from the kit"} /></Button>
        </>
      );
    }
    case "menu":
      return <MenuOptions d={data as DesignData<"menu">} set={set} menu={menu} boardSources={boardSources} boardMenus={boardMenus} />;
    case "promo":
      return <PromoOptions d={data as DesignData<"promo">} set={set} kit={kit} />;
    case "sticker":
      return <StickerOptions d={data as DesignData<"sticker">} set={set} kit={kit} hasMascot={hasMascot} />;
    case "label":
      return <LabelOptions d={data as DesignData<"label">} set={set} kit={kit} menu={menu} />;
    case "sign":
      return <SignOptions d={data as DesignData<"sign">} set={set} boardMenus={boardMenus} hasMascot={hasMascot} />;
    case "social":
      return <SocialOptions d={data as DesignData<"social">} set={set} kit={kit} menu={menu} />;
  }
}

function MenuOptions({
  d,
  set,
  menu: allRecipes,
  boardSources,
  boardMenus,
}: {
  d: DesignData<"menu">;
  set: (p: Partial<DesignData<"menu">>) => void;
  menu: MenuRecipe[];
  boardSources: Record<string, MenuRecipe[]>;
  boardMenus: { id: string; name: string }[];
}) {
  const menu = useMemo(
    () => (d.source && d.source !== "all" ? (boardSources[d.source] ?? []) : allRecipes),
    [d.source, boardSources, allRecipes],
  );
  const t = useT();
  const priced = useMemo(() => menu.filter((r) => r.sizes.some((s) => s.price !== null)), [menu]);
  const allCats = useMemo(() => [...new Set(priced.map((r) => r.category || "Other"))].sort(), [priced]);
  const order = d.categories.length ? d.categories : allCats;
  const shown = new Set(order);
  const hidden = new Set(d.hidden);

  const move = (cat: string, dir: -1 | 1) => {
    const list = [...order];
    const i = list.indexOf(cat);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    set({ categories: list });
  };
  const toggleCat = (cat: string) =>
    set({ categories: shown.has(cat) ? order.filter((c) => c !== cat) : [...order, cat] });

  return (
    <>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("Show")}</span>
        <select className={inputClass} value={d.source || "all"} onChange={(e) => set({ source: e.target.value, categories: [], hidden: [] })}>
          <option value="all">{t("Every recipe with a price")}</option>
          <option value="live">{t("Menus that are on now")}</option>
          {boardMenus.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-xs text-stone-500">{t("With a menu, the board uses its board names, hides sold-out items and stars featured ones.")}</span>
      </label>
      <Segmented label={t("Screen")} value={d.orientation} options={[{ value: "landscape", label: "Landscape TV" }, { value: "portrait", label: "Portrait" }]} onChange={(orientation) => set({ orientation })} />
      <Segmented label={t("Look")} value={d.theme} options={[{ value: "dark", label: "Chalkboard" }, { value: "light", label: "Light" }, { value: "brand", label: "Brand colour" }]} onChange={(theme) => set({ theme })} />
      <TextInput label={t("Title")} value={d.title} max={60} onChange={(title) => set({ title })} />
      <TextInput label={t("Subtitle")} value={d.subtitle} max={80} onChange={(subtitle) => set({ subtitle })} />
      <TextInput label={t("Footer")} value={d.footer} max={120} onChange={(footer) => set({ footer })} />
      <Toggle label={t("Show descriptions")} checked={d.showDescriptions} onChange={(showDescriptions) => set({ showDescriptions })} />
      <div>
        <p className="mb-1 text-sm font-medium text-stone-700"><Tr text={"Sections"} /></p>
        {allCats.length === 0 ? (
          <p className="text-sm text-stone-500"><Tr text={"Add menu prices to your recipes and they show up here."} /></p>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
            {[...order.filter((c) => allCats.includes(c)), ...allCats.filter((c) => !shown.has(c))].map((cat) => (
              <li key={cat} className="flex items-center gap-2 px-2 py-1.5 text-sm">
                <input type="checkbox" className="size-4 accent-brand-800" checked={shown.has(cat)} onChange={() => toggleCat(cat)} aria-label={t("Show {cat}", { cat })} />
                <span className={cn("flex-1", !shown.has(cat) && "text-stone-400")}>{cat}</span>
                {shown.has(cat) && (
                  <>
                    <button type="button" aria-label={t("Move {cat} up", { cat })} className="rounded p-1 text-stone-400 hover:bg-stone-100" onClick={() => move(cat, -1)}>
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button type="button" aria-label={t("Move {cat} down", { cat })} className="rounded p-1 text-stone-400 hover:bg-stone-100" onClick={() => move(cat, 1)}>
                      <ArrowDown className="size-3.5" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {priced.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-medium text-stone-700"><Tr text={"Items on the board"} /></summary>
          <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto">
            {priced.map((r) => (
              <li key={r.id}>
                <Toggle
                  label={r.name}
                  checked={!hidden.has(r.id)}
                  onChange={(on) => set({ hidden: on ? d.hidden.filter((x) => x !== r.id) : [...d.hidden, r.id] })}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="text-xs text-stone-500"><Tr text={"Prices come from your recipes. Change a price there and the board follows."} /></p>
    </>
  );
}

function PromoOptions({ d, set, kit }: { d: DesignData<"promo">; set: (p: Partial<DesignData<"promo">>) => void; kit: BrandKit }) {
  const t = useT();
  return (
    <>
      <Segmented label={t("Size")} value={d.format} options={[{ value: "poster", label: "Poster 2:3" }, { value: "square", label: "Square post" }]} onChange={(format) => set({ format })} />
      <Segmented label={t("Style")} value={d.style} options={[{ value: "block", label: "Block" }, { value: "framed", label: "Framed" }, { value: "split", label: "Split" }]} onChange={(style) => set({ style })} />
      <ColorPick label={t("Colour")} value={d.color} options={["primary", "secondary", "accent", "ink"]} colors={kit.colors} onChange={(color) => set({ color })} />
      <TextInput label={t("Small heading")} value={d.eyebrow} max={40} onChange={(eyebrow) => set({ eyebrow })} />
      <TextInput label={t("Headline")} value={d.headline} max={60} onChange={(headline) => set({ headline })} />
      <TextInput label={t("Description")} value={d.subhead} max={120} onChange={(subhead) => set({ subhead })} />
      <TextInput label={t("Price")} value={d.price} max={20} placeholder={formatMoney(5.75)} onChange={(price) => set({ price })} />
      <TextInput label={t("Details")} value={d.details} max={160} placeholder={t("Weekdays 2–4pm")} onChange={(details) => set({ details })} />
      <PhotoPick value={d.photo} onChange={(photo) => set({ photo })} hint={t("Block and Split styles show the photo.")} />
      <Toggle label={t("Show the mascot")} checked={d.mascot} onChange={(mascot) => set({ mascot })} />
    </>
  );
}

/** Upload or remove a photo for a design. */
function PhotoPick({ value, onChange, hint }: { value: string | null; onChange: (v: string | null) => void; hint?: string }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-stone-700"><Tr text={"Photo"} /></p>
      {value ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/uploads/${value}`} alt="" className="size-16 rounded-lg object-cover" />
          <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
            <X className="size-4" />{" "}<Tr text={"Remove"} /></Button>
        </div>
      ) : (
        <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-medium text-stone-800 ring-1 ring-stone-300 ring-inset hover:bg-stone-50">
          <ImageUp className="size-4" /> {uploading ? <Tr text={"Uploading…"} /> : <Tr text={"Add a photo"} />}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setUploading(true);
              setError(null);
              try {
                onChange(await uploadBrandImage(f));
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed.");
              } finally {
                setUploading(false);
              }
            }}
          />
        </label>
      )}
      {error && <p className="mt-1 text-sm text-red-600"><Tr text={error} /></p>}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

/** Picks which recipe a label or post is about. */
function RecipePick({ value, menu, onChange }: { value: string; menu: MenuRecipe[]; onChange: (id: string) => void }) {
  const t = useT();
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-stone-700">{t("Recipe")}</span>
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t("First recipe with a price")}</option>
        {menu.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function StickerOptions({ d, set, kit, hasMascot }: { d: DesignData<"sticker">; set: (p: Partial<DesignData<"sticker">>) => void; kit: BrandKit; hasMascot: boolean }) {
  const t = useT();
  return (
    <>
      <Segmented label={t("Shape")} value={d.shape} options={[{ value: "circle", label: "Circle" }, { value: "rounded", label: "Rounded square" }, { value: "arch", label: "Arch" }]} onChange={(shape) => set({ shape })} />
      <Segmented label={t("In the middle")} value={d.content} options={[{ value: "logo", label: "Logo" }, { value: "mascot", label: "Mascot" }, { value: "text", label: "Words" }]} onChange={(content) => set({ content })} />
      {d.content === "mascot" && !hasMascot && <p className="text-xs text-amber-700">{t("Turn the mascot on under Appearance to use it here.")}</p>}
      {d.content === "text" && <TextInput label={t("Words")} value={d.text} max={30} placeholder={t("Thank you!")} onChange={(text) => set({ text })} />}
      <ColorPick label={t("Colour")} value={d.color} options={["primary", "secondary", "accent", "ink", "paper"]} colors={kit.colors} onChange={(color) => set({ color })} />
      {d.shape === "circle" && <TextInput label={t("Words around the edge")} value={d.ring} max={40} placeholder={t("Leave empty for none")} onChange={(ring) => set({ ring })} />}
    </>
  );
}

function LabelOptions({ d, set, kit, menu }: { d: DesignData<"label">; set: (p: Partial<DesignData<"label">>) => void; kit: BrandKit; menu: MenuRecipe[] }) {
  const t = useT();
  return (
    <>
      <Segmented label={t("Kind")} value={d.type} options={[{ value: "shelf", label: "Shelf tag" }, { value: "grab", label: "Grab-and-go" }, { value: "allergen", label: "Allergen card" }]} onChange={(type) => set({ type })} />
      <RecipePick value={d.recipeId} menu={menu} onChange={(recipeId) => set({ recipeId })} />
      <ColorPick label={t("Colour")} value={d.color} options={["primary", "secondary", "accent", "ink"]} colors={kit.colors} onChange={(color) => set({ color })} />
      {d.type !== "allergen" && <Toggle label={t("Show price")} checked={d.showPrice} onChange={(showPrice) => set({ showPrice })} />}
      {d.type === "grab" && <Toggle label={t("Lines for made and use-by dates")} checked={d.dateLine} onChange={(dateLine) => set({ dateLine })} />}
      <p className="text-xs text-stone-500">{t("Name, description, price and allergens come from the recipe, so they stay right when it changes.")}</p>
    </>
  );
}

const SIGN_STARTER_TITLES = ["", "Ask about our seasonal drinks", "Wi-Fi", "Today's specials"];

function SignOptions({ d, set, boardMenus, hasMascot }: { d: DesignData<"sign">; set: (p: Partial<DesignData<"sign">>) => void; boardMenus: { id: string; name: string }[]; hasMascot: boolean }) {
  const t = useT();
  return (
    <>
      <Segmented
        label={t("Kind")}
        value={d.type}
        options={[{ value: "tent", label: "Table tent" }, { value: "wifi", label: "Wi-Fi card" }, { value: "aframe", label: "A-frame" }, { value: "specials", label: "Specials" }]}
        // A starter title from one kind rarely suits another, so start fresh.
        onChange={(type) => set(SIGN_STARTER_TITLES.includes(d.title) ? { type, title: "" } : { type })}
      />
      <Segmented label={t("Look")} value={d.theme} options={[{ value: "chalk", label: "Chalkboard" }, { value: "paper", label: "Light" }, { value: "brand", label: "Brand colour" }]} onChange={(theme) => set({ theme })} />
      <TextInput label={t("Title")} value={d.title} max={60} placeholder={d.type === "wifi" ? "Wi-Fi" : d.type === "specials" ? t("Today's specials") : ""} onChange={(title) => set({ title })} />
      {(d.type === "tent" || d.type === "aframe") && (
        <TextInput label={t("Lines")} value={d.body} max={400} multiline hint={t("One per line.")} onChange={(body) => set({ body })} />
      )}
      {d.type === "wifi" && (
        <>
          <TextInput label={t("Network name")} value={d.network} max={60} onChange={(network) => set({ network })} />
          <TextInput label={t("Password")} value={d.password} max={60} onChange={(password) => set({ password })} />
          <p className="text-xs text-stone-500">{t("The QR code lets guests join by pointing their camera at it.")}</p>
        </>
      )}
      {d.type === "specials" && (
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-stone-700">{t("Show")}</span>
          <select className={inputClass} value={d.source || "live"} onChange={(e) => set({ source: e.target.value })}>
            <option value="live">{t("Menus that are on now")}</option>
            {boardMenus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <Toggle label={t("Show the mascot")} checked={d.mascot} onChange={(mascot) => set({ mascot })} />
      {d.mascot && !hasMascot && <p className="text-xs text-amber-700">{t("Turn the mascot on under Appearance to use it here.")}</p>}
    </>
  );
}

function SocialOptions({ d, set, kit, menu }: { d: DesignData<"social">; set: (p: Partial<DesignData<"social">>) => void; kit: BrandKit; menu: MenuRecipe[] }) {
  const t = useT();
  return (
    <>
      <Segmented label={t("Size")} value={d.format} options={[{ value: "post", label: "Post 1:1" }, { value: "story", label: "Story 9:16" }]} onChange={(format) => set({ format })} />
      <RecipePick value={d.recipeId} menu={menu} onChange={(recipeId) => set({ recipeId })} />
      <ColorPick label={t("Colour")} value={d.color} options={["primary", "secondary", "accent", "ink"]} colors={kit.colors} onChange={(color) => set({ color })} />
      <TextInput label={t("Small heading")} value={d.eyebrow} max={40} onChange={(eyebrow) => set({ eyebrow })} />
      <TextInput label={t("Headline")} value={d.headline} max={60} placeholder={t("Uses the recipe name")} onChange={(headline) => set({ headline })} />
      <TextInput label={t("Description")} value={d.subhead} max={140} placeholder={t("Uses the recipe description")} onChange={(subhead) => set({ subhead })} />
      <TextInput label={t("Price")} value={d.price} max={20} placeholder={t("Uses the recipe price")} onChange={(price) => set({ price })} />
      <PhotoPick value={d.photo} onChange={(photo) => set({ photo })} />
      <Toggle label={t("Show the mascot")} checked={d.mascot} onChange={(mascot) => set({ mascot })} />
    </>
  );
}
