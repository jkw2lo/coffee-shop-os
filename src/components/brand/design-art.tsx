"use client";

import { useId, type ReactNode } from "react";
import type { DesignKind } from "@/db/schema";
import {
  balanceColumns,
  buildMenuSections,
  formatPrice,
  viewsFor,
  wrapText,
  type AnyDesignData,
  type DesignData,
  type MenuRecipe,
} from "@/core/brand/designs";
import { textOn, type BrandKit } from "@/core/brand/kit";
import { FONT_BOLD, FONT_FAMILY } from "./fonts";
import { fitSize, IconArt, LogoAt } from "./logo";
import { Mascot } from "@/components/mascot/mascot";
import type { MascotSettings } from "@/core/mascot";
import { LabelArt, SignArt, SocialArt, StickerArt } from "./design-art-extra";

const KRAFT = "#c9a27e";
const KRAFT_DARK = "#a9825e";

type Fonts = { head: string; body: string; bold: number };
const fontsOf = (kit: BrandKit): Fonts => ({
  head: FONT_FAMILY[kit.headingFont],
  body: FONT_FAMILY[kit.bodyFont],
  bold: FONT_BOLD[kit.headingFont],
});
const toneOn = (bg: string) => (textOn(bg) === "#ffffff" ? "reverse" : "color");

function Pattern({ id, kind, color, scale = 1 }: { id: string; kind: string; color: string; scale?: number }) {
  const s = 40 * scale;
  return (
    <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
      {kind === "stripes" && <rect width={s / 2} height={s} fill={color} />}
      {kind === "dots" && <circle cx={s / 2} cy={s / 2} r={s / 7} fill={color} />}
      {kind === "waves" && (
        <path d={`M0 ${s / 2} q${s / 4} ${-s / 4} ${s / 2} 0 t${s / 2} 0`} fill="none" stroke={color} strokeWidth={s / 12} />
      )}
      {kind === "beans" && (
        <g transform={`translate(${s * 0.15} ${s * 0.15}) scale(${(s * 0.7) / 100})`}>
          <ellipse cx="50" cy="50" rx="27" ry="38" transform="rotate(30 50 50)" fill={color} />
          <path d="M36 20 c18 14 -8 46 28 60" fill="none" stroke="#00000033" strokeWidth="6" />
        </g>
      )}
    </pattern>
  );
}

function Lines({
  lines,
  x,
  y,
  size,
  gap = 1.25,
  anchor = "middle",
  ...rest
}: {
  lines: string[];
  x: number;
  y: number;
  size: number;
  gap?: number;
  anchor?: "start" | "middle" | "end";
  fill: string;
  fontFamily: string;
  fontWeight?: number;
  letterSpacing?: number;
  opacity?: number;
}) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} {...rest}>
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : size * gap}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

// ── Cup ──────────────────────────────────────────────────────────────────

function CupArt({ kit, d, uid }: { kit: BrandKit; d: DesignData<"cup">; uid: string }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const body = c[d.body];
  const sleeveColor = d.body === "secondary" ? c.primary : KRAFT;
  const cup = "M290 340 L910 340 L830 1320 L370 1320 Z";
  const logoBg = d.sleeve ? sleeveColor : body;
  const textColor = textOn(body) === "#ffffff" ? "#ffffff" : c.ink;
  return (
    <svg viewBox="0 0 1200 1500" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={`${uid}-cup`}>
          <path d={cup} />
        </clipPath>
        <linearGradient id={`${uid}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.65" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <Pattern id={`${uid}-pat`} kind={d.pattern} color={textOn(body) === "#ffffff" ? "#ffffff22" : "#00000018"} scale={1.2} />
      </defs>
      <rect width="1200" height="1500" fill={c.paper} />
      <rect y="1300" width="1200" height="200" fill="#000" opacity="0.04" />
      <ellipse cx="610" cy="1330" rx="330" ry="34" fill="#000" opacity="0.16" />
      <path d="M560 190 c-30 -40 30 -60 0 -110 M640 180 c-24 -34 24 -50 0 -92" fill="none" stroke="#000" strokeOpacity="0.07" strokeWidth="14" strokeLinecap="round" />
      <path d={cup} fill={body} />
      <g clipPath={`url(#${uid}-cup)`}>
        {d.pattern !== "none" && <rect width="1200" height="1500" fill={`url(#${uid}-pat)`} />}
        {d.sleeve && <path d="M240 690 L960 690 L935 1000 L265 1000 Z" fill={sleeveColor} />}
        <rect width="1200" height="1500" fill={`url(#${uid}-shade)`} />
        <path d="M385 340 L445 340 L410 1320 L365 1320 Z" fill="#fff" opacity="0.13" />
      </g>
      {/* Lid */}
      <path d="M262 340 L938 340 Q948 310 924 300 L276 300 Q252 310 262 340 Z" fill="#f4f1ec" />
      <path d="M300 300 Q310 232 420 226 L780 226 Q890 232 900 300 Z" fill="#fbf9f6" />
      <path d="M262 340 L938 340" stroke="#00000018" strokeWidth="4" />
      <rect x="540" y="236" width="120" height="22" rx="11" fill="#00000014" />
      <LogoAt kit={kit} tone={toneOn(logoBg)} x={600} y={d.sleeve ? 845 : 760} size={d.sleeve ? 260 : 320} />
      {d.line && (
        <text x="600" y={d.sleeve ? 1080 : 1000} textAnchor="middle" fill={textColor} fontFamily={f.body} fontSize={fitSize(d.line, 420, 36, 0.55)} letterSpacing="3">
          {d.line}
        </text>
      )}
      {d.showWebsite && kit.contact.website && (
        <text x="600" y="1250" textAnchor="middle" fill={textColor} fontFamily={f.body} fontSize="26" opacity="0.85" letterSpacing="2">
          {kit.contact.website}
        </text>
      )}
    </svg>
  );
}

// ── Bag ──────────────────────────────────────────────────────────────────

function BagArt({ kit, d, uid }: { kit: BrandKit; d: DesignData<"bag">; uid: string }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const paper = d.paper === "kraft" ? KRAFT : d.paper === "white" ? "#fbfaf7" : c[d.paper];
  const text = textOn(paper) === "#ffffff" ? "#ffffff" : d.paper === "kraft" ? c.ink : c.primary;
  const big = d.logoSize === "large";
  const extras = [d.showWebsite && kit.contact.website, d.showInstagram && kit.contact.instagram].filter(Boolean).join("   ·   ");
  const handle = d.paper === "kraft" ? KRAFT_DARK : "#00000030";
  // Front face is a little left of centre so the side gusset shows on the right.
  const front = "M220 430 L880 430 L880 1390 L220 1390 Z";
  return (
    <svg viewBox="0 0 1200 1500" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-bag`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.10" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.10" />
        </linearGradient>
      </defs>
      <rect width="1200" height="1500" fill={c.paper} />
      <rect y="1360" width="1200" height="140" fill="#000" opacity="0.04" />
      <ellipse cx="620" cy="1398" rx="440" ry="26" fill="#000" opacity="0.16" />
      {/* Handles: back one first, then the twisted front one */}
      <path d="M470 440 C470 240 760 240 760 440" fill="none" stroke={handle} strokeWidth="22" strokeLinecap="round" opacity="0.6" />
      <path d="M430 450 C430 220 700 220 700 450" fill="none" stroke={handle} strokeWidth="24" strokeLinecap="round" />
      <path d="M430 450 C430 220 700 220 700 450" fill="none" stroke={paper} strokeWidth="14" strokeLinecap="round" />
      <path d="M430 450 C430 220 700 220 700 450" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="14" strokeDasharray="6 12" />
      {/* Side gusset with its centre fold */}
      <path d="M880 430 L990 460 L990 1360 L880 1390 Z" fill={paper} />
      <path d="M880 430 L990 460 L990 1360 L880 1390 Z" fill="#000" opacity="0.16" />
      <path d="M935 445 L935 1330 L880 1390 M935 1330 L990 1360" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="3" />
      {/* Front */}
      <path d={front} fill={paper} />
      <path d={front} fill={`url(#${uid}-bag)`} />
      <rect x="220" y="430" width="660" height="70" fill="#fff" opacity="0.07" />
      <path d="M220 500 L880 500" stroke="#000" strokeOpacity="0.10" strokeWidth="3" />
      <path d="M220 1310 L880 1310" stroke="#000" strokeOpacity="0.06" strokeWidth="3" />
      <LogoAt kit={kit} tone={toneOn(paper)} x={550} y={big ? 820 : 780} size={big ? 380 : 220} />
      {d.line && (
        <text x="550" y={big ? 1090 : 970} textAnchor="middle" fill={text} fontFamily={f.head} fontWeight={f.bold} fontSize={fitSize(d.line, 540, 48, 0.55)}>
          {d.line}
        </text>
      )}
      {extras && (
        <text x="550" y="1255" textAnchor="middle" fill={text} fontFamily={f.body} fontSize={fitSize(extras, 600, 28, 0.55)} letterSpacing="2" opacity="0.85">
          {extras}
        </text>
      )}
    </svg>
  );
}

// ── Napkin ───────────────────────────────────────────────────────────────

function NapkinArt({ kit, d, uid }: { kit: BrandKit; d: DesignData<"napkin">; uid: string }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const fill = d.color === "white" ? "#ffffff" : d.color === "kraft" ? KRAFT : c[d.color];
  const corner = d.placement === "corner";
  const ink = textOn(fill) === "#ffffff" ? "#ffffff" : c.primary;
  return (
    <svg viewBox="0 0 1200 1200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <Pattern id={`${uid}-pat`} kind={d.pattern} color={textOn(fill) === "#ffffff" ? "#ffffff26" : `${c.primary}22`} />
        <clipPath id={`${uid}-nap`}>
          <rect x="170" y="170" width="860" height="860" rx="6" />
        </clipPath>
      </defs>
      <rect width="1200" height="1200" fill={c.paper} />
      <g transform="rotate(-5 600 600)">
        <rect x="186" y="194" width="860" height="860" rx="6" fill="#000" opacity="0.1" />
        <rect x="170" y="170" width="860" height="860" rx="6" fill={fill} />
        <g clipPath={`url(#${uid}-nap)`}>
          {d.pattern !== "none" && <rect x="170" y="170" width="860" height="860" fill={`url(#${uid}-pat)`} />}
          <path d="M170 600 L1030 600 M600 170 L600 1030" stroke="#000" strokeOpacity="0.05" strokeWidth="6" />
          <rect x="190" y="190" width="820" height="820" fill="none" stroke="#000" strokeOpacity="0.05" strokeWidth="3" strokeDasharray="2 10" />
        </g>
        <LogoAt kit={kit} tone={toneOn(fill)} x={corner ? 830 : 600} y={corner ? 810 : 580} size={corner ? 220 : 340} />
        {d.line && (
          <text x={corner ? 830 : 600} y={corner ? 960 : 820} textAnchor="middle" fill={ink} fontFamily={f.body} fontSize={fitSize(d.line, corner ? 300 : 520, 30, 0.58)} letterSpacing="3">
            {d.line}
          </text>
        )}
      </g>
    </svg>
  );
}

// ── Business card ────────────────────────────────────────────────────────

function CardArt({ kit, d, side }: { kit: BrandKit; d: DesignData<"card">; side: "front" | "back" }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const contact = [d.phone, d.email, d.website, d.instagram].filter(Boolean);

  if (side === "front") {
    const bg = d.layout === "minimal" ? c.paper : d.layout === "bold" ? c.accent : c.primary;
    return (
      <svg viewBox="0 0 1050 600" xmlns="http://www.w3.org/2000/svg">
        <rect width="1050" height="600" fill={bg} />
        {d.layout === "bold" ? (
          <>
            <LogoAt kit={kit} tone={toneOn(bg)} x={230} y={300} size={300} />
            <text x="440" y="290" fill={textOn(bg)} fontFamily={f.head} fontWeight={f.bold} fontSize={fitSize(kit.name, 560, 84, 0.6)}>
              {kit.name}
            </text>
            {kit.tagline && (
              <text x="444" y="350" fill={textOn(bg)} fontFamily={f.body} fontSize={fitSize(kit.tagline, 540, 30, 0.55)} opacity="0.85">
                {kit.tagline}
              </text>
            )}
          </>
        ) : (
          <LogoAt kit={kit} tone={toneOn(bg)} x={525} y={300} size={d.layout === "minimal" ? 250 : 340} />
        )}
      </svg>
    );
  }

  const bg = d.layout === "bold" ? c.primary : c.paper;
  const fg = textOn(bg) === "#ffffff" ? "#ffffff" : c.ink;
  const accent = d.layout === "bold" ? c.secondary : c.primary;
  const left = 90;
  return (
    <svg viewBox="0 0 1050 600" xmlns="http://www.w3.org/2000/svg">
      <rect width="1050" height="600" fill={bg} />
      {d.layout === "classic" && <rect y="560" width="1050" height="40" fill={c.primary} />}
      {d.layout === "minimal" && <path d={`M${left} 300 L${left + 60} 300`} stroke={accent} strokeWidth="4" />}
      <text x={left} y="190" fill={fg} fontFamily={f.head} fontWeight={f.bold} fontSize={fitSize(d.person || kit.name, 560, 58, 0.58)}>
        {d.person || kit.name}
      </text>
      {d.title && (
        <text x={left} y="244" fill={accent} fontFamily={f.body} fontSize="30" letterSpacing="3">
          {d.title.toUpperCase()}
        </text>
      )}
      <Lines lines={contact} x={left} y={360} size={28} gap={1.45} anchor="start" fill={fg} fontFamily={f.body} />
      {d.address && (
        <Lines lines={wrapText(d.address, 34, 2)} x={960} y={470} size={24} anchor="end" fill={fg} fontFamily={f.body} opacity={0.8} />
      )}
      <LogoAt kit={kit} tone={toneOn(bg)} x={880} y={190} size={170} />
    </svg>
  );
}

// ── Menu board ───────────────────────────────────────────────────────────

function MenuArt({ kit, d, menu }: { kit: BrandKit; d: DesignData<"menu">; menu: MenuRecipe[] }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const portrait = d.orientation === "portrait";
  const W = portrait ? 1080 : 1920;
  const H = portrait ? 1920 : 1080;
  const bg = d.theme === "dark" ? "#17120f" : d.theme === "light" ? c.paper : c.primary;
  const fg = d.theme === "light" ? c.ink : textOn(bg) === "#ffffff" ? "#f8f4ee" : c.ink;
  const price = d.theme === "light" ? c.primary : d.theme === "dark" ? c.secondary : c.secondary;
  const muted = d.theme === "light" ? `${c.ink}99` : "#ffffffaa";

  const sections = buildMenuSections(menu, { categories: d.categories, hidden: d.hidden });
  const pad = portrait ? 70 : 90;
  const headerH = portrait ? 300 : 210;
  const footerH = d.footer ? 80 : 30;
  const colGap = 70;
  const rowsPer = (s: (typeof sections)[number]) => s.items.length * (d.showDescriptions ? 1.7 : 1) + (s.columns.length ? 2.85 : 2.2);

  // Try 1–3 columns and keep whichever gives the biggest text that fits both ways.
  const layoutFor = (n: number) => {
    const cols = balanceColumns(sections, n);
    const colW = (W - pad * 2 - colGap * (n - 1)) / n;
    const maxRows = Math.max(1, ...cols.map((col) => col.reduce((a, s) => a + rowsPer(s), 0)));
    const row = Math.min(portrait ? 78 : 70, (H - headerH - footerH - pad) / maxRows);
    const fitWidth = Math.min(
      ...sections.flatMap((s) => [
        colW / (s.title.length * 1.45 * 0.72),
        ...s.items.map((it) => colW / (it.name.length * 0.52 + Math.max(1, s.columns.length) * 3.3 + 0.6)),
      ]),
    );
    return { cols, colW, row, size: Math.min(row * 0.56, fitWidth) };
  };
  const options = (portrait ? [1, 2] : [1, 2, 3]).filter((n) => n <= Math.max(1, sections.length)).map(layoutFor);
  const { cols, colW, row, size } = options.reduce((best, o) => (o.size > best.size + 0.5 ? o : best));

  const header: ReactNode = portrait ? (
    <>
      <LogoAt kit={kit} tone={toneOn(bg)} x={W / 2} y={140} size={150} />
      <text x={W / 2} y={262} textAnchor="middle" fill={fg} fontFamily={f.head} fontWeight={f.bold} fontSize="64">
        {d.title}
      </text>
    </>
  ) : (
    <>
      <LogoAt kit={kit} tone={toneOn(bg)} x={pad + 70} y={pad + 50} size={140} />
      <text x={pad + 175} y={pad + 62} fill={fg} fontFamily={f.head} fontWeight={f.bold} fontSize="76">
        {d.title}
      </text>
      {d.subtitle && (
        <text x={pad + 178} y={pad + 108} fill={muted} fontFamily={f.body} fontSize="30">
          {d.subtitle}
        </text>
      )}
    </>
  );

  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={W} height={H} fill={bg} />
      {header}
      {sections.length === 0 && (
        <text x={W / 2} y={H / 2} textAnchor="middle" fill={muted} fontFamily={f.body} fontSize="40">
          Add menu prices to your recipes to fill this board.
        </text>
      )}
      {cols.map((col, ci) => {
        const x0 = pad + ci * (colW + colGap);
        let y = headerH;
        return (
          <g key={ci}>
            {col.map((s) => {
              const colStep = size * 3.3;
              const hasCols = s.columns.length > 0;
              const startY = y;
              const titleY = startY + row * 1.2;
              const ruleY = startY + row * (hasCols ? 2.05 : 1.55);
              y += row * (hasCols ? 2.85 : 2.2);
              const priceX = (n: number, i: number) => x0 + colW - (n - 1 - i) * colStep;
              const items = s.items.map((it) => {
                const iy = y;
                y += row * (d.showDescriptions ? 1.7 : 1);
                return (
                  <g key={it.id}>
                    <text x={x0} y={iy} fill={fg} fontFamily={f.body} fontSize={size}>
                      {it.name}
                    </text>
                    {d.showDescriptions && it.description && (
                      <text x={x0} y={iy + row * 0.62} fill={muted} fontFamily={f.body} fontSize={size * 0.62}>
                        {wrapText(it.description, Math.floor((colW - colStep * it.prices.length) / (size * 0.34)), 1)[0]}
                      </text>
                    )}
                    {it.prices.map((p, pi) => (
                      <text key={pi} x={priceX(it.prices.length, pi)} y={iy} textAnchor="end" fill={price} fontFamily={f.body} fontWeight={600} fontSize={size}>
                        {formatPrice(p)}
                      </text>
                    ))}
                  </g>
                );
              });
              return (
                <g key={s.title}>
                  <text x={x0} y={titleY} fill={fg} fontFamily={f.head} fontWeight={f.bold} fontSize={size * 1.45} letterSpacing="2">
                    {s.title.toUpperCase()}
                  </text>
                  {s.columns.map((label, pi) => (
                    <text key={label} x={priceX(s.columns.length, pi)} y={ruleY - row * 0.22} textAnchor="end" fill={muted} fontFamily={f.body} fontSize={size * 0.5} letterSpacing="1">
                      {label.toUpperCase()}
                    </text>
                  ))}
                  <path d={`M${x0} ${ruleY} H${x0 + colW}`} stroke={fg} strokeOpacity="0.25" strokeWidth="2" />
                  {items}
                </g>
              );
            })}
          </g>
        );
      })}
      {d.footer && (
        <text x={W / 2} y={H - 45} textAnchor="middle" fill={muted} fontFamily={f.body} fontSize={portrait ? 26 : 28}>
          {d.footer}
        </text>
      )}
    </svg>
  );
}

// ── Promo board ──────────────────────────────────────────────────────────

function PromoArt({ kit, d, uid, mascot }: { kit: BrandKit; d: DesignData<"promo">; uid: string; mascot: MascotSettings | null }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const square = d.format === "square";
  const W = square ? 1080 : 1200;
  const H = square ? 1080 : 1800;
  const main = c[d.color];
  const onMain = textOn(main) === "#ffffff" ? "#ffffff" : c.ink;
  const photo = d.photo ? `/api/uploads/${d.photo}` : null;
  const mascotSize = square ? 220 : 300;
  const extra =
    d.mascot && mascot ? (
      <Mascot settings={mascot} mood="cheer" box={{ x: 40, y: H - mascotSize - 30, width: mascotSize, height: mascotSize }} />
    ) : null;

  const headSize = Math.min(square ? 120 : 150, (W - 160) / Math.max(4, Math.min(d.headline.length, 14) * 0.55));
  const headLines = wrapText(d.headline, Math.max(6, Math.floor((W - 160) / (headSize * 0.52))), 3);
  const subLines = wrapText(d.subhead, square ? 38 : 34, 3);
  const detailLines = wrapText(d.details, square ? 50 : 44, 3);

  const priceTag = (x: number, y: number, r: number) =>
    d.price ? (
      <g>
        <circle cx={x} cy={y} r={r} fill={c.accent} />
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={textOn(c.accent)} fontFamily={f.head} fontWeight={f.bold} fontSize={fitSize(d.price, r * 1.6, r * 0.62, 0.6)}>
          {d.price}
        </text>
      </g>
    ) : null;

  if (d.style === "framed") {
    const fg = c.ink;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
        <rect width={W} height={H} fill={c.paper} />
        <rect x="40" y="40" width={W - 80} height={H - 80} fill="none" stroke={main} strokeWidth="14" />
        <rect x="64" y="64" width={W - 128} height={H - 128} fill="none" stroke={main} strokeWidth="3" />
        <LogoAt kit={kit} tone="color" x={W / 2} y={square ? 190 : 250} size={square ? 170 : 230} />
        {d.eyebrow && (
          <text x={W / 2} y={square ? 340 : 480} textAnchor="middle" fill={main} fontFamily={f.body} fontSize="34" letterSpacing="8">
            {d.eyebrow.toUpperCase()}
          </text>
        )}
        <Lines lines={headLines} x={W / 2} y={square ? 450 : 640} size={headSize} gap={1.05} fill={fg} fontFamily={f.head} fontWeight={f.bold} />
        <Lines lines={subLines} x={W / 2} y={(square ? 450 : 640) + headLines.length * headSize * 1.05 + 30} size={square ? 36 : 44} fill={fg} fontFamily={f.body} opacity={0.85} />
        {priceTag(W / 2, square ? 870 : 1400, square ? 90 : 120)}
        <Lines lines={detailLines} x={W / 2} y={H - (square ? 70 : 170)} size={square ? 26 : 32} fill={fg} fontFamily={f.body} opacity={0.75} />
        {extra}
    </svg>
    );
  }

  if (d.style === "split") {
    const splitY = square ? 540 : 900;
    const splitHead = headSize * (square ? 0.72 : 0.9);
    const splitSubY = splitY + (square ? 165 : 280) + (headLines.length - 1) * splitHead * 1.05 + (square ? 62 : 90);
    return (
      <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <Pattern id={`${uid}-pat`} kind="beans" color={`${onMain}22`} scale={2} />
          <clipPath id={`${uid}-top`}>
            <rect width={W} height={splitY} />
          </clipPath>
        </defs>
        <rect width={W} height={H} fill={c.paper} />
        <rect width={W} height={splitY} fill={main} />
        {photo ? (
          <image href={photo} width={W} height={splitY} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${uid}-top)`} />
        ) : (
          <>
            <rect width={W} height={splitY} fill={`url(#${uid}-pat)`} />
            <IconArt icon={kit.logo.made.icon === "none" ? "cup" : kit.logo.made.icon} color={onMain} x={W / 2 - 160} y={splitY / 2 - 160} size={320} weight={4} />
          </>
        )}
        {priceTag(W - 170, splitY, square ? 90 : 120)}
        {d.eyebrow && (
          <text x="90" y={splitY + (square ? 75 : 150)} fill={main} fontFamily={f.body} fontSize={square ? 26 : 32} letterSpacing="7">
            {d.eyebrow.toUpperCase()}
          </text>
        )}
        <Lines lines={headLines} x={90} y={splitY + (square ? 165 : 280)} size={splitHead} gap={1.05} anchor="start" fill={c.ink} fontFamily={f.head} fontWeight={f.bold} />
        <Lines lines={wrapText(d.subhead, square ? 44 : 34, square ? 2 : 3)} x={90} y={splitSubY} size={square ? 28 : 42} anchor="start" fill={c.ink} fontFamily={f.body} opacity={0.85} />
        <Lines lines={wrapText(d.details, square ? 56 : 44, square ? 1 : 3)} x={90} y={H - (square ? 50 : 120)} size={square ? 22 : 30} anchor="start" fill={c.ink} fontFamily={f.body} opacity={0.7} />
        <LogoAt kit={kit} tone="color" x={W - 150} y={H - (square ? 100 : 170)} size={square ? 130 : 180} />
        {extra}
    </svg>
    );
  }

  // Block: a full-colour poster, with the photo on top when there is one.
  const photoH = photo ? (square ? 460 : 800) : 0;
  const top = photo ? photoH + (square ? 90 : 130) : square ? 230 : 420;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={`${uid}-photo`}>
          <rect width={W} height={photoH} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill={main} />
      {photo && <image href={photo} width={W} height={photoH} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${uid}-photo)`} />}
      {!photo && <LogoAt kit={kit} tone={toneOn(main)} x={W / 2} y={square ? 120 : 210} size={square ? 150 : 220} />}
      {d.eyebrow && (
        <g>
          <rect x={W / 2 - (d.eyebrow.length * 11 + 50)} y={top - 50} width={d.eyebrow.length * 22 + 100} height="64" rx="32" fill={c.accent} />
          <text x={W / 2} y={top - 8} textAnchor="middle" fill={textOn(c.accent)} fontFamily={f.body} fontWeight={600} fontSize="28" letterSpacing="5">
            {d.eyebrow.toUpperCase()}
          </text>
        </g>
      )}
      <Lines lines={headLines} x={W / 2} y={top + headSize + 20} size={headSize} gap={1.02} fill={onMain} fontFamily={f.head} fontWeight={f.bold} />
      <Lines lines={subLines} x={W / 2} y={top + headSize + 40 + headLines.length * headSize * 1.02} size={square ? 34 : 44} fill={onMain} fontFamily={f.body} opacity={0.9} />
      {d.price && (
        <text x={W / 2} y={H - (square ? 170 : 330)} textAnchor="middle" fill={c.accent === main ? onMain : c.accent} fontFamily={f.head} fontWeight={f.bold} fontSize={square ? 96 : 130}>
          {d.price}
        </text>
      )}
      <Lines lines={detailLines} x={W / 2} y={H - (square ? 90 : 200)} size={square ? 26 : 32} fill={onMain} fontFamily={f.body} opacity={0.8} />
      {photo && <LogoAt kit={kit} tone={toneOn(main)} x={W - 130} y={H - 130} size={150} />}
      {extra}
    </svg>
  );
}

/** Renders one view of a design as an SVG that fills its container's width. */
export function DesignArt({
  kind,
  data,
  kit,
  view,
  menu = [],
  menus,
  mascot = null,
  className,
}: {
  kind: DesignKind;
  data: AnyDesignData;
  kit: BrandKit;
  view?: string;
  /** Every priced recipe. */
  menu?: MenuRecipe[];
  /** Board rows per source ("live" or a menu id), from the Menus page. */
  menus?: Record<string, MenuRecipe[]>;
  /** The shop mascot, for designs that can show it. */
  mascot?: MascotSettings | null;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const v = view ?? viewsFor(kind, data)[0].id;
  let art: ReactNode;
  switch (kind) {
    case "cup":
      art = <CupArt kit={kit} d={data as DesignData<"cup">} uid={uid} />;
      break;
    case "bag":
      art = <BagArt kit={kit} d={data as DesignData<"bag">} uid={uid} />;
      break;
    case "napkin":
      art = <NapkinArt kit={kit} d={data as DesignData<"napkin">} uid={uid} />;
      break;
    case "card":
      art = <CardArt kit={kit} d={data as DesignData<"card">} side={v === "back" ? "back" : "front"} />;
      break;
    case "menu":
      {
        const d = data as DesignData<"menu">;
        art = <MenuArt kit={kit} d={d} menu={d.source && d.source !== "all" ? (menus?.[d.source] ?? []) : menu} />;
      }
      break;
    case "promo":
      art = <PromoArt kit={kit} d={data as DesignData<"promo">} uid={uid} mascot={mascot} />;
      break;
    case "sticker":
      art = <StickerArt kit={kit} d={data as DesignData<"sticker">} mascot={mascot} uid={uid} />;
      break;
    case "label":
      art = <LabelArt kit={kit} d={data as DesignData<"label">} menu={menu} />;
      break;
    case "sign":
      {
        const d = data as DesignData<"sign">;
        art = <SignArt kit={kit} d={d} mascot={mascot} rows={d.type === "specials" ? (menus?.[d.source || "live"] ?? []) : []} />;
      }
      break;
    case "social":
      art = <SocialArt kit={kit} d={data as DesignData<"social">} menu={menu} mascot={mascot} uid={uid} />;
      break;
  }
  return <div className={className}>{art}</div>;
}
