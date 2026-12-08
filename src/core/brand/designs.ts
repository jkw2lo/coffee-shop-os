import { z } from "zod";
import { formatMoney } from "@/core/money";
import type { DesignKind } from "@/db/schema";

const short = (max: number) => z.string().trim().max(max);
const colorRole = z.enum(["primary", "secondary", "accent", "ink", "paper"]);
const uploadName = z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/).nullable();
export const PATTERNS = ["none", "stripes", "dots", "beans", "waves"] as const;
const pattern = z.enum(PATTERNS);

export const designSchemas = {
  cup: z.object({
    body: colorRole,
    pattern,
    line: short(60),
    showWebsite: z.boolean(),
    sleeve: z.boolean(),
  }),
  bag: z.object({
    paper: z.enum(["kraft", "white", "primary", "secondary"]),
    logoSize: z.enum(["small", "large"]),
    line: short(60),
    showWebsite: z.boolean(),
    showInstagram: z.boolean(),
  }),
  napkin: z.object({
    color: z.enum(["white", "kraft", "primary", "secondary", "paper"]),
    placement: z.enum(["corner", "center"]),
    pattern,
    line: short(40),
  }),
  card: z.object({
    layout: z.enum(["classic", "bold", "minimal"]),
    person: short(60),
    title: short(60),
    phone: short(30),
    email: short(80),
    website: short(80),
    address: short(120),
    instagram: short(40),
  }),
  menu: z.object({
    orientation: z.enum(["landscape", "portrait"]),
    theme: z.enum(["dark", "light", "brand"]),
    title: short(60),
    subtitle: short(80),
    /** Categories in board order. Empty shows every category. */
    categories: z.array(short(60)).max(20),
    /** Recipes to leave off the board. */
    hidden: z.array(z.string()).max(500),
    footer: short(120),
    showDescriptions: z.boolean(),
    /** "all" = every priced recipe, "live" = menus on today, or a menu id. */
    source: short(40),
  }),
  promo: z.object({
    format: z.enum(["poster", "square"]),
    style: z.enum(["block", "framed", "split"]),
    color: colorRole,
    eyebrow: short(40),
    headline: short(60),
    subhead: short(120),
    price: short(20),
    details: short(160),
    photo: uploadName,
    mascot: z.boolean(),
  }),
  sticker: z.object({
    shape: z.enum(["circle", "rounded", "arch"]),
    content: z.enum(["logo", "mascot", "text"]),
    color: colorRole,
    text: short(30),
    /** Words around the edge of a round sticker. */
    ring: short(40),
  }),
  label: z.object({
    type: z.enum(["shelf", "grab", "allergen"]),
    /** Empty uses the first recipe with a price. */
    recipeId: short(40),
    showPrice: z.boolean(),
    dateLine: z.boolean(),
    color: colorRole,
  }),
  sign: z.object({
    type: z.enum(["tent", "wifi", "aframe", "specials"]),
    theme: z.enum(["chalk", "paper", "brand"]),
    title: short(60),
    body: z.string().trim().max(400),
    network: short(60),
    password: short(60),
    /** Specials board: "live" (menus on today) or a menu id. */
    source: short(40),
    mascot: z.boolean(),
  }),
  social: z.object({
    format: z.enum(["post", "story"]),
    recipeId: short(40),
    eyebrow: short(40),
    /** Empty uses the recipe's name. */
    headline: short(60),
    subhead: short(140),
    /** Empty uses the recipe's price. */
    price: short(20),
    color: colorRole,
    mascot: z.boolean(),
    photo: uploadName,
  }),
} satisfies Record<DesignKind, z.ZodType>;

export type DesignData<K extends DesignKind> = z.infer<(typeof designSchemas)[K]>;
export type AnyDesignData = { [K in DesignKind]: DesignData<K> }[DesignKind];

export const DESIGN_INFO: Record<
  DesignKind,
  { label: string; plural: string; blurb: string; views: { id: string; label: string; width: number; height: number }[]; printNote: string }
> = {
  cup: {
    label: "Cup",
    plural: "Cups",
    blurb: "Hot cup with logo, colour and pattern, plus an optional sleeve.",
    views: [{ id: "mockup", label: "Cup", width: 1200, height: 1500 }],
    printNote:
      "Cup printers fit your art to their own cup template. Send them this mockup with your logo file and colour codes.",
  },
  bag: {
    label: "Takeaway bag",
    plural: "Bags",
    blurb: "Paper bag in kraft, white or your colour, with logo and handle.",
    views: [{ id: "mockup", label: "Bag", width: 1200, height: 1500 }],
    printNote: "Bag printers usually print one or two colours. Send this mockup with your logo and colour codes.",
  },
  napkin: {
    label: "Napkin",
    plural: "Napkins",
    blurb: "Printed napkin or tissue with a corner or centred logo.",
    views: [{ id: "mockup", label: "Napkin", width: 1200, height: 1200 }],
    printNote: "Napkins print best with one colour on white or kraft. Keep fine detail to a minimum.",
  },
  card: {
    label: "Business card",
    plural: "Business cards",
    blurb: "Standard 3.5 × 2 in card, front and back.",
    views: [
      { id: "front", label: "Front", width: 1050, height: 600 },
      { id: "back", label: "Back", width: 1050, height: 600 },
    ],
    printNote: "Exports at 3.5 × 2 in, 300 dpi. Most print shops accept the PNGs as they are.",
  },
  menu: {
    label: "Menu board",
    plural: "Menu boards",
    blurb: "Drinks and prices straight from your recipes, for a TV or poster.",
    views: [{ id: "board", label: "Board", width: 1920, height: 1080 }],
    printNote: "Sized for a TV screen. Prices come from your recipes, so update a recipe and re-export.",
  },
  promo: {
    label: "Promo board",
    plural: "Promo boards",
    blurb: "Seasonal drink, happy hour or event, as a poster or social post.",
    views: [{ id: "art", label: "Poster", width: 1200, height: 1800 }],
    printNote: "The poster is 2:3, so it prints at 24 × 36 in or 12 × 18 in. The square version fits Instagram.",
  },
  sticker: {
    label: "Sticker",
    plural: "Stickers",
    blurb: "Cup stickers and bag seals with your logo, mascot or a short message.",
    views: [{ id: "art", label: "Sticker", width: 1200, height: 1200 }],
    printNote: "The PNG has a transparent background. Sticker printers cut around the shape; 2 or 3 in works for cups and bags.",
  },
  label: {
    label: "Label",
    plural: "Labels",
    blurb: "Shelf tags, grab-and-go labels and allergen cards, filled in from your recipes.",
    views: [{ id: "label", label: "Shelf tag", width: 900, height: 450 }],
    printNote: "Shelf tags are 3 × 1.5 in, grab-and-go labels 2.5 in square and allergen cards 4 × 6 in, all at 300 dpi.",
  },
  sign: {
    label: "In-store sign",
    plural: "Signs",
    blurb: "Table tents, a Wi-Fi card, an A-frame chalkboard and a specials board.",
    views: [{ id: "sign", label: "Sign", width: 1200, height: 1800 }],
    printNote: "Table tents and specials print at 4 × 6 in, the Wi-Fi card at 4 × 3 in and the A-frame at 24 × 36 in.",
  },
  social: {
    label: "Social post",
    plural: "Social posts",
    blurb: "An Instagram post or story for a drink, with name and price from the recipe.",
    views: [{ id: "post", label: "Post", width: 1080, height: 1080 }],
    printNote: "Posts are 1080 × 1080 and stories 1080 × 1920, the sizes Instagram expects.",
  },
};

/** The views (and pixel sizes) of a design, given its options. */
export function viewsFor(kind: DesignKind, data: AnyDesignData) {
  const views = DESIGN_INFO[kind].views;
  if (kind === "menu" && (data as DesignData<"menu">).orientation === "portrait") {
    return [{ id: "board", label: "Board", width: 1080, height: 1920 }];
  }
  if (kind === "promo" && (data as DesignData<"promo">).format === "square") {
    return [{ id: "art", label: "Square", width: 1080, height: 1080 }];
  }
  if (kind === "sticker" && (data as DesignData<"sticker">).shape === "arch") {
    return [{ id: "art", label: "Sticker", width: 1000, height: 1200 }];
  }
  if (kind === "label") {
    const type = (data as DesignData<"label">).type;
    if (type === "grab") return [{ id: "label", label: "Grab-and-go label", width: 750, height: 750 }];
    if (type === "allergen") return [{ id: "label", label: "Allergen card", width: 1200, height: 1800 }];
    return [{ id: "label", label: "Shelf tag", width: 900, height: 450 }];
  }
  if (kind === "sign") {
    const type = (data as DesignData<"sign">).type;
    if (type === "wifi") return [{ id: "sign", label: "Wi-Fi card", width: 1200, height: 900 }];
    if (type === "aframe") return [{ id: "sign", label: "A-frame", width: 1600, height: 2400 }];
    return [{ id: "sign", label: type === "specials" ? "Specials board" : "Table tent", width: 1200, height: 1800 }];
  }
  if (kind === "social" && (data as DesignData<"social">).format === "story") {
    return [{ id: "post", label: "Story", width: 1080, height: 1920 }];
  }
  return views;
}

export function defaultDesign(kind: DesignKind, ctx: { tagline: string; website: string; instagram: string; phone: string; email: string; address: string; owner: string }): AnyDesignData {
  switch (kind) {
    case "cup":
      return { body: "primary", pattern: "none", line: ctx.tagline, showWebsite: !!ctx.website, sleeve: true };
    case "bag":
      return { paper: "kraft", logoSize: "large", line: ctx.tagline, showWebsite: !!ctx.website, showInstagram: !!ctx.instagram };
    case "napkin":
      return { color: "white", placement: "corner", pattern: "none", line: "" };
    case "card":
      return {
        layout: "classic",
        person: ctx.owner,
        title: "Owner",
        phone: ctx.phone,
        email: ctx.email,
        website: ctx.website,
        address: ctx.address,
        instagram: ctx.instagram,
      };
    case "menu":
      return {
        orientation: "landscape",
        theme: "dark",
        title: "Menu",
        subtitle: "",
        categories: [],
        hidden: [],
        footer: "Oat, almond and soy milk available. Ask us about allergens.",
        showDescriptions: false,
        source: "all",
      };
    case "promo":
      return {
        format: "poster",
        style: "block",
        color: "primary",
        eyebrow: "New this season",
        headline: "Maple Oat Latte",
        subhead: "Espresso, oat milk and real maple syrup.",
        price: formatMoney(5.75),
        details: "Hot or iced. Available while it lasts.",
        photo: null,
        mascot: false,
      };
    case "sticker":
      return { shape: "circle", content: "logo", color: "primary", text: "Thank you!", ring: ctx.tagline || "Freshly made, every day" };
    case "label":
      return { type: "shelf", recipeId: "", showPrice: true, dateLine: true, color: "primary" };
    case "sign":
      return {
        type: "tent",
        theme: "paper",
        title: "Ask about our seasonal drinks",
        body: "Pumpkin spice latte\nMaple oat latte\nPeppermint mocha",
        network: "",
        password: "",
        source: "live",
        mascot: true,
      };
    case "social":
      return { format: "post", recipeId: "", eyebrow: "New on the menu", headline: "", subhead: "", price: "", color: "primary", mascot: true, photo: null };
  }
}

/** Validates design data for a kind, filling anything missing from the defaults. */
export function parseDesign(kind: DesignKind, raw: unknown, fallback: AnyDesignData) {
  const merged = { ...(fallback as object), ...((raw && typeof raw === "object" ? raw : {}) as object) };
  return designSchemas[kind].safeParse(merged);
}

// ── Menu board layout ────────────────────────────────────────────────────

export type MenuRecipe = {
  id: string;
  name: string;
  category: string;
  description: string;
  sizes: { name: string; price: number | null }[];
  allergens?: string[];
};

/** The recipe a label or post is about: the chosen one, else the first with a price. */
export function pickRecipe(menu: MenuRecipe[], id: string) {
  return menu.find((r) => r.id === id) ?? menu.find((r) => r.sizes.some((s) => s.price !== null)) ?? menu[0] ?? null;
}

/** The lowest price of a recipe, e.g. 4.75, or null. */
export function fromPrice(r: MenuRecipe | null) {
  const prices = (r?.sizes ?? []).map((s) => s.price).filter((p): p is number => p !== null);
  return prices.length ? Math.min(...prices) : null;
}

export type MenuSection = {
  title: string;
  /** Size names shown as price columns, if the section's drinks share them. */
  columns: string[];
  items: { id: string; name: string; description: string; prices: (number | null)[] }[];
};

/** Groups priced recipes into board sections, in the chosen category order. */
export function buildMenuSections(recipes: MenuRecipe[], opts: { categories: string[]; hidden: string[] }): MenuSection[] {
  const hidden = new Set(opts.hidden);
  const byCat = new Map<string, MenuRecipe[]>();
  for (const r of recipes) {
    if (hidden.has(r.id) || !r.sizes.some((s) => s.price !== null)) continue;
    const cat = r.category || "Other";
    byCat.set(cat, [...(byCat.get(cat) ?? []), r]);
  }
  const order = opts.categories.length ? opts.categories.filter((c) => byCat.has(c)) : [...byCat.keys()].sort();

  return order.map((title) => {
    const list = byCat.get(title)!;
    const columns: string[] = [];
    for (const r of list) for (const s of r.sizes) if (s.price !== null && !columns.includes(s.name)) columns.push(s.name);
    const useColumns = columns.length > 1 && columns.length <= 3;
    return {
      title,
      columns: useColumns ? columns : [],
      items: list.map((r) => {
        const priced = r.sizes.filter((s) => s.price !== null);
        return {
          id: r.id,
          name: r.name,
          description: r.description,
          prices: useColumns
            ? columns.map((c) => r.sizes.find((s) => s.name === c)?.price ?? null)
            : [Math.min(...priced.map((s) => s.price!))],
        };
      }),
    };
  });
}

/** Splits sections into `n` columns with roughly equal rows. */
export function balanceColumns<T extends { items: unknown[] }>(sections: T[], n: number): T[][] {
  const cols: T[][] = Array.from({ length: n }, () => []);
  const heights = new Array(n).fill(0);
  const total = sections.reduce((s, x) => s + x.items.length + 2, 0);
  let col = 0;
  for (const s of sections) {
    const h = s.items.length + 2;
    if (col < n - 1 && heights[col] > 0 && heights[col] + h / 2 > total / n) col++;
    cols[col].push(s);
    heights[col] += h;
  }
  return cols;
}

export function formatPrice(n: number | null) {
  if (n === null) return "";
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/** Splits text into lines of roughly `maxChars`. */
export function wrapText(text: string, maxChars: number, maxLines = 4): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > maxChars && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}
