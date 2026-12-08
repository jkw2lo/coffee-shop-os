"use client";

import { useId } from "react";
import type { BrandKit, LogoIcon } from "@/core/brand/kit";
import { FONT_BOLD, FONT_FAMILY } from "./fonts";

/** Simple line icons drawn in a 100×100 box. */
export function IconArt({ icon, color, x = 0, y = 0, size = 100, weight = 6 }: {
  icon: LogoIcon;
  color: string;
  x?: number;
  y?: number;
  size?: number;
  weight?: number;
}) {
  if (icon === "none") return null;
  const common = {
    fill: "none",
    stroke: color,
    strokeWidth: weight,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  let art: React.ReactNode;
  switch (icon) {
    case "cup":
      art = (
        <>
          <path d="M22 44 h48 v14 a24 24 0 0 1 -48 0 z" {...common} />
          <path d="M70 48 h6 a9 9 0 0 1 0 18 h-8" {...common} />
          <path d="M16 88 h66" {...common} />
          <path d="M36 32 c-5 -6 5 -10 0 -18 M50 32 c-5 -6 5 -10 0 -18" {...common} />
        </>
      );
      break;
    case "bean":
      art = (
        <>
          <ellipse cx="50" cy="50" rx="27" ry="38" transform="rotate(30 50 50)" {...common} />
          <path d="M36 20 c18 14 -8 46 28 60" {...common} transform="rotate(4 50 50)" />
        </>
      );
      break;
    case "leaf":
      art = (
        <>
          <path d="M20 80 C20 40 45 18 82 18 C82 58 60 80 20 80 Z" {...common} />
          <path d="M20 80 L62 38 M40 60 h14 M50 50 v-12" {...common} />
        </>
      );
      break;
    case "steam":
      art = (
        <path
          d="M30 86 c-10 -12 10 -20 0 -34 s10 -22 0 -36 M50 86 c-10 -12 10 -20 0 -34 s10 -22 0 -36 M70 86 c-10 -12 10 -20 0 -34 s10 -22 0 -36"
          {...common}
        />
      );
      break;
    case "pot":
      art = (
        <>
          <path d="M32 16 h36 l-6 30 h-24 z" {...common} />
          <path d="M38 46 h24 l10 38 h-44 z" {...common} />
          <path d="M68 24 h8 l-4 16 M32 22 l-10 -4" {...common} />
        </>
      );
      break;
    case "sun":
      art = (
        <>
          <circle cx="50" cy="50" r="18" {...common} />
          <path
            d="M50 12 v12 M50 76 v12 M12 50 h12 M76 50 h12 M23 23 l8 8 M69 69 l8 8 M77 23 l-8 8 M31 69 l-8 8"
            {...common}
          />
        </>
      );
      break;
    case "star":
      art = <path d="M50 12 L61 38 L89 40 L67 58 L74 86 L50 71 L26 86 L33 58 L11 40 L39 38 Z" {...common} />;
      break;
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>{art}</g>
  );
}

/** Rough font size so a line of text fits `width`. */
export function fitSize(text: string, width: number, max: number, perChar = 0.62) {
  return Math.min(max, width / Math.max(1, text.length * perChar));
}

/** color: main on paper · reverse: paper on main · ink: one dark colour · white: one light colour. */
export type LogoTone = "color" | "reverse" | "ink" | "white";

/**
 * The shop's logo: an uploaded image, or one drawn from the kit.
 * Square (400×400) except the wordmark (600×200).
 */
export function Logo({
  kit,
  tone = "color",
  className,
  box,
}: {
  kit: BrandKit;
  tone?: LogoTone;
  className?: string;
  /** Position when nested inside another SVG. */
  box?: { x: number; y: number; width: number; height: number };
}) {
  const uid = useId().replace(/:/g, "");
  const { colors } = kit;
  const made = kit.logo.made;
  const head = FONT_FAMILY[kit.headingFont];
  const body = FONT_FAMILY[kit.bodyFont];
  const bold = FONT_BOLD[kit.headingFont];
  const fg = tone === "color" ? colors.primary : tone === "reverse" ? colors.paper : tone === "ink" ? colors.ink : "#ffffff";
  const onFg = tone === "color" || tone === "ink" ? colors.paper : tone === "white" ? colors.ink : colors.primary;

  if (kit.logo.source === "upload") {
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" {...box} aria-label={`${kit.name} logo`}>
        <image href={`/api/uploads/${kit.logo.file}`} x="0" y="0" width="400" height="400" preserveAspectRatio="xMidYMid meet" />
      </svg>
    );
  }

  const name = made.text || kit.name;
  const label = `${name} logo`;

  if (made.style === "wordmark") {
    const hasIcon = made.icon !== "none";
    const textX = hasIcon ? 150 : 20;
    const width = hasIcon ? 430 : 560;
    return (
      <svg viewBox="0 0 600 200" className={className} role="img" {...box} aria-label={label}>
        {hasIcon && <IconArt icon={made.icon} color={fg} x={20} y={40} size={110} weight={7} />}
        <text
          x={textX}
          y={made.subtext ? 112 : 128}
          fill={fg}
          fontFamily={head}
          fontWeight={bold}
          fontSize={fitSize(name, width, 92)}
        >
          {name}
        </text>
        {made.subtext && (
          <text x={textX + 2} y={160} fill={fg} fontFamily={body} fontSize={fitSize(made.subtext, width, 30, 0.6)} letterSpacing="4">
            {made.subtext.toUpperCase()}
          </text>
        )}
      </svg>
    );
  }

  if (made.style === "stacked") {
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" {...box} aria-label={label}>
        <IconArt icon={made.icon === "none" ? "cup" : made.icon} color={fg} x={130} y={40} size={140} weight={6} />
        <text x="200" y="268" textAnchor="middle" fill={fg} fontFamily={head} fontWeight={bold} fontSize={fitSize(name, 360, 64)}>
          {name}
        </text>
        {made.subtext && (
          <text x="200" y="318" textAnchor="middle" fill={fg} fontFamily={body} fontSize={fitSize(made.subtext, 340, 24, 0.66)} letterSpacing="5">
            {made.subtext.toUpperCase()}
          </text>
        )}
      </svg>
    );
  }

  if (made.style === "monogram") {
    const initials = made.initials || name.slice(0, 2).toUpperCase();
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" {...box} aria-label={label}>
        <circle cx="200" cy="200" r="190" fill={fg} />
        <circle cx="200" cy="200" r="168" fill="none" stroke={onFg} strokeWidth="4" />
        <text x="200" y="200" dominantBaseline="central" textAnchor="middle" fill={onFg} fontFamily={head} fontWeight={bold} fontSize={initials.length > 2 ? 130 : 170}>
          {initials}
        </text>
      </svg>
    );
  }

  if (made.style === "stamp") {
    return (
      <svg viewBox="0 0 400 400" className={className} role="img" {...box} aria-label={label}>
        <rect x="14" y="74" width="372" height="252" rx="24" fill="none" stroke={fg} strokeWidth="8" />
        <rect x="30" y="90" width="340" height="220" rx="14" fill="none" stroke={fg} strokeWidth="3" />
        {made.icon !== "none" && <IconArt icon={made.icon} color={fg} x={170} y={104} size={60} weight={7} />}
        <text x="200" y={made.icon !== "none" ? 222 : 206} textAnchor="middle" fill={fg} fontFamily={head} fontWeight={bold} fontSize={fitSize(name.toUpperCase(), 310, 58, 0.68)}>
          {name.toUpperCase()}
        </text>
        {made.subtext && (
          <text x="200" y="276" textAnchor="middle" fill={fg} fontFamily={body} fontSize={fitSize(made.subtext, 290, 22, 0.66)} letterSpacing="4">
            {`★ ${made.subtext.toUpperCase()} ★`}
          </text>
        )}
      </svg>
    );
  }

  // Round badge with the name around the top and the subtext around the bottom.
  const top = `${uid}-top`;
  const bottom = `${uid}-bottom`;
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" {...box} aria-label={label}>
      <defs>
        <path id={top} d="M 72 200 A 128 128 0 0 1 328 200" />
        <path id={bottom} d="M 58 200 A 142 142 0 0 0 342 200" />
      </defs>
      <circle cx="200" cy="200" r="194" fill={fg} />
      <circle cx="200" cy="200" r="178" fill="none" stroke={onFg} strokeWidth="3" />
      <circle cx="200" cy="200" r="104" fill="none" stroke={onFg} strokeWidth="3" />
      <text fill={onFg} fontFamily={head} fontWeight={bold} fontSize={fitSize(name, 330, 44, 0.75)} letterSpacing="3">
        <textPath href={`#${top}`} startOffset="50%" textAnchor="middle">
          {name.toUpperCase()}
        </textPath>
      </text>
      {made.subtext && (
        <text fill={onFg} fontFamily={body} fontSize={fitSize(made.subtext, 300, 24, 0.7)} letterSpacing="4" dominantBaseline="hanging">
          <textPath href={`#${bottom}`} startOffset="50%" textAnchor="middle">
            {made.subtext.toUpperCase()}
          </textPath>
        </text>
      )}
      <circle cx="56" cy="200" r="6" fill={onFg} />
      <circle cx="344" cy="200" r="6" fill={onFg} />
      <IconArt icon={made.icon === "none" ? "cup" : made.icon} color={onFg} x={145} y={145} size={110} weight={6} />
    </svg>
  );
}

/** The logo placed inside a larger SVG, centred on x, y. */
export function LogoAt({
  kit,
  tone,
  x,
  y,
  size,
}: {
  kit: BrandKit;
  tone?: LogoTone;
  x: number;
  y: number;
  size: number;
}) {
  const wide = kit.logo.source === "made" && kit.logo.made.style === "wordmark";
  const w = wide ? size * 1.8 : size;
  const h = wide ? w / 3 : size;
  return <Logo kit={kit} tone={tone} box={{ x: x - w / 2, y: y - h / 2, width: w, height: h }} />;
}
