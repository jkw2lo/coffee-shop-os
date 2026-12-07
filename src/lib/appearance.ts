/** Per-person look: colour theme and text size. Stored on the user and in a cookie. */

export const THEMES = ["espresso", "matcha", "berry", "ocean", "citrus", "slate", "brand"] as const;
export type ThemeId = (typeof THEMES)[number];

export const THEME_INFO: Record<ThemeId, { label: string; swatch: string }> = {
  espresso: { label: "Espresso", swatch: "#70432b" },
  matcha: { label: "Matcha", swatch: "#4f7a3a" },
  berry: { label: "Berry", swatch: "#8e3b6b" },
  ocean: { label: "Ocean", swatch: "#2f6190" },
  citrus: { label: "Citrus", swatch: "#c0561a" },
  slate: { label: "Slate", swatch: "#475569" },
  brand: { label: "My brand colour", swatch: "" },
};

export type Appearance = { theme: ThemeId; largeText: boolean; brandColor?: string };

export const APPEARANCE_COOKIE = "shopos_look";
export const DEFAULT_APPEARANCE: Appearance = { theme: "espresso", largeText: false };

const HEX = /^#[0-9a-f]{6}$/i;

export function readAppearance(raw: unknown): Appearance {
  const v = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const theme = THEMES.includes(v.theme as ThemeId) ? (v.theme as ThemeId) : "espresso";
  const brandColor = typeof v.brandColor === "string" && HEX.test(v.brandColor) ? v.brandColor : undefined;
  return { theme: theme === "brand" && !brandColor ? "espresso" : theme, largeText: v.largeText === true, brandColor };
}

/** Compact cookie form: "theme|lg|hex", read by the script that runs before the page draws. */
export function encodeAppearance(a: Appearance) {
  return [a.theme, a.largeText ? "lg" : "", a.brandColor?.slice(1) ?? ""].join("|");
}

/**
 * Runs in <head> before first paint so the chosen look never flashes the default.
 * Plain ES5 on purpose: it's inlined as a string.
 */
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${APPEARANCE_COOKIE}=([^;]*)/);if(!m)return;var p=decodeURIComponent(m[1]).split("|"),d=document.documentElement;if(p[0]&&p[0]!=="espresso"){d.setAttribute("data-theme",p[0]);if(p[0]==="brand"&&/^[0-9a-f]{6}$/i.test(p[2]))d.style.setProperty("--theme-base","#"+p[2]);}if(p[1]==="lg")d.setAttribute("data-text","lg");}catch(e){}})();`;
