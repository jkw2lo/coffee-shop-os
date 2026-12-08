import type { BrandKit } from "@/core/brand/kit";
import { LogoAt, type LogoTone } from "./logo";

/** The logo's standard versions, used by the logo set and the brand guide. */
export type Variant = {
  id: string;
  label: string;
  hint: string;
  size: number;
  tone: LogoTone;
  /** Background behind the logo; null keeps it transparent. */
  bg: (kit: BrandKit) => string | null;
  shape: "square" | "circle" | "rounded";
  logoScale: number;
};

export const LOGO_VARIANTS: Variant[] = [
  { id: "full", label: "Full colour", hint: "Transparent background, for most uses", size: 1200, tone: "color", bg: () => null, shape: "square", logoScale: 0.82 },
  { id: "reversed", label: "Reversed", hint: "On your main colour", size: 1200, tone: "reverse", bg: (k) => k.colors.primary, shape: "square", logoScale: 0.78 },
  { id: "one-dark", label: "One colour, dark", hint: "Stamps, receipts and one-colour printing", size: 1200, tone: "ink", bg: () => null, shape: "square", logoScale: 0.82 },
  { id: "one-light", label: "One colour, light", hint: "On dark photos and chalkboards", size: 1200, tone: "white", bg: (k) => k.colors.ink, shape: "square", logoScale: 0.78 },
  { id: "avatar", label: "Social avatar", hint: "Instagram, Google and delivery apps crop it round", size: 1080, tone: "reverse", bg: (k) => k.colors.primary, shape: "circle", logoScale: 0.66 },
  { id: "icon", label: "App icon", hint: "Square with rounded corners, 512 px", size: 512, tone: "reverse", bg: (k) => k.colors.primary, shape: "rounded", logoScale: 0.7 },
];

/** One logo variant as a standalone SVG. */
export function LogoVariantArt({ kit, v }: { kit: BrandKit; v: Variant }) {
  const bg = v.bg(kit);
  const s = v.size;
  return (
    <svg viewBox={`0 0 ${s} ${s}`} width={s} height={s} xmlns="http://www.w3.org/2000/svg">
      {bg && v.shape === "square" && <rect width={s} height={s} fill={bg} />}
      {bg && v.shape === "circle" && <circle cx={s / 2} cy={s / 2} r={s / 2} fill={bg} />}
      {bg && v.shape === "rounded" && <rect width={s} height={s} rx={s * 0.22} fill={bg} />}
      <LogoAt kit={kit} tone={v.tone} x={s / 2} y={s / 2} size={s * v.logoScale} />
    </svg>
  );
}

