import { z } from "zod";

/** Fonts the studio offers. Loaded in components/brand/fonts.ts. */
export const FONT_IDS = [
  "geist",
  "fraunces",
  "playfair",
  "dmSerif",
  "spaceGrotesk",
  "poppins",
  "josefin",
  "bebas",
  "archivoBlack",
  "caveat",
] as const;
export type FontId = (typeof FONT_IDS)[number];

export const FONT_LABELS: Record<FontId, string> = {
  geist: "Geist (clean sans)",
  fraunces: "Fraunces (soft serif)",
  playfair: "Playfair (classic serif)",
  dmSerif: "DM Serif (editorial)",
  spaceGrotesk: "Space Grotesk (modern)",
  poppins: "Poppins (friendly round)",
  josefin: "Josefin Sans (vintage)",
  bebas: "Bebas Neue (tall caps)",
  archivoBlack: "Archivo Black (heavy)",
  caveat: "Caveat (handwritten)",
};

export const LOGO_STYLES = ["badge", "wordmark", "stacked", "monogram", "stamp"] as const;
export type LogoStyle = (typeof LOGO_STYLES)[number];

export const LOGO_STYLE_LABELS: Record<LogoStyle, string> = {
  badge: "Round badge",
  wordmark: "Wordmark",
  stacked: "Icon above name",
  monogram: "Monogram",
  stamp: "Stamp",
};

export const LOGO_ICONS = ["cup", "bean", "leaf", "steam", "pot", "sun", "star", "none"] as const;
export type LogoIcon = (typeof LOGO_ICONS)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #3e261c");
const short = (max: number) => z.string().trim().max(max);

export const brandColorsSchema = z.object({
  primary: hex,
  secondary: hex,
  accent: hex,
  ink: hex,
  paper: hex,
});
export type BrandColors = z.infer<typeof brandColorsSchema>;
export type ColorRole = keyof BrandColors;

export const COLOR_ROLE_LABELS: Record<ColorRole, { label: string; hint: string }> = {
  primary: { label: "Main", hint: "Your signature colour: logo, cups, signs" },
  secondary: { label: "Second", hint: "Backgrounds and patterns" },
  accent: { label: "Accent", hint: "Prices, highlights, call-outs" },
  ink: { label: "Text", hint: "Body text on light backgrounds" },
  paper: { label: "Paper", hint: "Light background" },
};

export const logoMadeSchema = z.object({
  style: z.enum(LOGO_STYLES),
  icon: z.enum(LOGO_ICONS),
  text: short(40),
  subtext: short(50),
  initials: short(3),
});
export type LogoMade = z.infer<typeof logoMadeSchema>;

const uploadName = z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/, "Bad file");

export const brandKitSchema = z.object({
  name: short(60).min(1, "Add your shop's name"),
  tagline: short(80),
  colors: brandColorsSchema,
  headingFont: z.enum(FONT_IDS),
  bodyFont: z.enum(FONT_IDS),
  logo: z.discriminatedUnion("source", [
    z.object({ source: z.literal("made"), made: logoMadeSchema }),
    z.object({ source: z.literal("upload"), file: uploadName, made: logoMadeSchema }),
  ]),
  contact: z.object({
    website: short(80),
    instagram: short(40),
    phone: short(30),
    email: short(80),
    address: short(120),
  }),
  /** How the brand sounds, for whoever writes signs and posts. */
  voice: short(600),
});
export type BrandKit = z.infer<typeof brandKitSchema>;

export const PALETTES: { name: string; colors: BrandColors }[] = [
  { name: "Espresso", colors: { primary: "#3e261c", secondary: "#c8a27a", accent: "#d9572b", ink: "#1f1410", paper: "#f7f1ea" } },
  { name: "Sage", colors: { primary: "#3f5b4a", secondary: "#a9c0a6", accent: "#e0a458", ink: "#1d2a22", paper: "#f4f1e8" } },
  { name: "Midnight", colors: { primary: "#1d2b4f", secondary: "#8fb3d9", accent: "#f2b134", ink: "#101626", paper: "#f5f3ee" } },
  { name: "Terracotta", colors: { primary: "#b5523b", secondary: "#f0c9a7", accent: "#2f5d62", ink: "#2b1a14", paper: "#fbf4ec" } },
  { name: "Mono", colors: { primary: "#111111", secondary: "#d4d4d4", accent: "#e63946", ink: "#111111", paper: "#ffffff" } },
  { name: "Blossom", colors: { primary: "#c45a7c", secondary: "#ffd6a5", accent: "#4f8a7b", ink: "#3a2e39", paper: "#fffaf3" } },
  { name: "Citrus", colors: { primary: "#1f6f50", secondary: "#ffe08a", accent: "#ff7a1a", ink: "#15281f", paper: "#fffdf5" } },
];

export const FONT_PAIRS: { name: string; heading: FontId; body: FontId }[] = [
  { name: "Classic", heading: "playfair", body: "geist" },
  { name: "Craft", heading: "fraunces", body: "josefin" },
  { name: "Modern", heading: "spaceGrotesk", body: "geist" },
  { name: "Friendly", heading: "poppins", body: "poppins" },
  { name: "Bold", heading: "bebas", body: "poppins" },
  { name: "Editorial", heading: "dmSerif", body: "geist" },
  { name: "Handmade", heading: "caveat", body: "josefin" },
  { name: "Heavy", heading: "archivoBlack", body: "spaceGrotesk" },
];

export function initialsOf(name: string) {
  const words = name.replace(/[^\p{L}\p{N}\s&]/gu, "").split(/\s+/).filter(Boolean);
  const skip = new Set(["the", "and", "&", "of", "co", "cafe", "café", "coffee"]);
  const main = words.filter((w) => !skip.has(w.toLowerCase()));
  return (main.length ? main : words)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function defaultKit(shopName: string): BrandKit {
  const name = shopName.trim() || "My Coffee";
  return {
    name,
    tagline: "",
    colors: PALETTES[0].colors,
    headingFont: "fraunces",
    bodyFont: "josefin",
    logo: {
      source: "made",
      made: { style: "badge", icon: "cup", text: name, subtext: "Coffee & kitchen", initials: initialsOf(name) },
    },
    contact: { website: "", instagram: "", phone: "", email: "", address: "" },
    voice: "",
  };
}

/** Black or white, whichever reads better on `bg`. */
export function textOn(bg: string): string {
  const n = parseInt(bg.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#111111" : "#ffffff";
}
