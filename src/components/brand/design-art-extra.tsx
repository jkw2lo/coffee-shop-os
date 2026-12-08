"use client";

import qrcode from "qrcode-generator";
import { Mascot } from "@/components/mascot/mascot";
import { useT } from "@/i18n/client";
import { formatPrice, fromPrice, pickRecipe, wrapText, type DesignData, type MenuRecipe } from "@/lib/brand/designs";
import { textOn, type BrandKit } from "@/lib/brand/kit";
import type { MascotSettings } from "@/lib/mascot";
import { FONT_BOLD, FONT_FAMILY } from "./fonts";
import { fitSize, LogoAt } from "./logo";

type Fonts = { head: string; body: string; bold: number };
const fontsOf = (kit: BrandKit): Fonts => ({
  head: FONT_FAMILY[kit.headingFont],
  body: FONT_FAMILY[kit.bodyFont],
  bold: FONT_BOLD[kit.headingFont],
});
const onColor = (bg: string, kit: BrandKit) => (textOn(bg) === "#ffffff" ? "#ffffff" : kit.colors.ink);
const toneOn = (bg: string) => (textOn(bg) === "#ffffff" ? "reverse" : "color");
const money = (n: number | null) => (n === null ? "" : `$${formatPrice(n)}`);

/** Text in lines, centred on x unless told otherwise. */
function Lines({
  lines,
  x,
  y,
  size,
  gap = 1.22,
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

function MascotAt({ mascot, x, y, size, mood = "happy" }: { mascot: MascotSettings | null; x: number; y: number; size: number; mood?: "happy" | "cheer" }) {
  if (!mascot) return null;
  return <Mascot settings={mascot} mood={mood} box={{ x: x - size / 2, y: y - size / 2, width: size, height: size }} />;
}

// ── Sticker ──────────────────────────────────────────────────────────────

export function StickerArt({ kit, d, mascot, uid }: { kit: BrandKit; d: DesignData<"sticker">; mascot: MascotSettings | null; uid: string }) {
  const f = fontsOf(kit);
  const bg = kit.colors[d.color];
  const fg = onColor(bg, kit);
  const arch = d.shape === "arch";
  const W = arch ? 1000 : 1200;
  const H = 1200;
  const cx = W / 2;
  const cy = arch ? 700 : 600;
  const ring = d.shape === "circle" && d.ring.trim();
  const inner = ring ? 400 : d.shape === "circle" ? 520 : 470;

  const outline =
    d.shape === "circle" ? (
      <>
        <circle cx={cx} cy={cy} r="590" fill="#ffffff" />
        <circle cx={cx} cy={cy} r="560" fill={bg} />
      </>
    ) : d.shape === "rounded" ? (
      <>
        <rect x="20" y="20" width="1160" height="1160" rx="210" fill="#ffffff" />
        <rect x="50" y="50" width="1100" height="1100" rx="185" fill={bg} />
      </>
    ) : (
      <>
        <path d="M20 1180 V500 A480 480 0 0 1 980 500 V1180 Z" fill="#ffffff" />
        <path d="M50 1150 V500 A450 450 0 0 1 950 500 V1150 Z" fill={bg} />
      </>
    );

  let middle;
  if (d.content === "mascot" && mascot) {
    middle = <MascotAt mascot={mascot} x={cx} y={cy - 10} size={inner * 1.35} />;
  } else if (d.content === "text" || (d.content === "mascot" && !mascot)) {
    const lines = wrapText(d.text || kit.name, 10, 3);
    const size = Math.min(230, fitSize(lines.reduce((a, b) => (a.length > b.length ? a : b), ""), inner * 1.6, 230, 0.58));
    middle = (
      <Lines lines={lines} x={cx} y={cy + size * 0.35 - ((lines.length - 1) * size * 1.05) / 2} size={size} gap={1.05} fill={fg} fontFamily={f.head} fontWeight={f.bold} />
    );
  } else {
    middle = <LogoAt kit={kit} tone={toneOn(bg)} x={cx} y={cy} size={inner * 1.4} />;
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      {outline}
      {ring && (
        <>
          <defs>
            <path id={`${uid}-ring`} d={`M ${cx - 470} ${cy} A 470 470 0 1 1 ${cx + 470} ${cy}`} />
          </defs>
          <circle cx={cx} cy={cy} r="415" fill="none" stroke={fg} strokeWidth="6" opacity="0.5" />
          <text fill={fg} fontFamily={f.body} fontSize={fitSize(d.ring.toUpperCase(), 1300, 76, 0.62)} letterSpacing="10" fontWeight={600}>
            <textPath href={`#${uid}-ring`} startOffset="50%" textAnchor="middle">
              {d.ring.toUpperCase()}
            </textPath>
          </text>
        </>
      )}
      {middle}
    </svg>
  );
}

// ── Label ────────────────────────────────────────────────────────────────

export function LabelArt({ kit, d, menu }: { kit: BrandKit; d: DesignData<"label">; menu: MenuRecipe[] }) {
  const t = useT();
  const f = fontsOf(kit);
  const c = kit.colors;
  const band = c[d.color];
  const r = pickRecipe(menu, d.recipeId);
  const name = r?.name ?? t("Recipe name");
  const price = d.showPrice ? money(fromPrice(r)) : "";
  const allergens = (r?.allergens ?? []).map((a) => t(a));

  if (d.type === "shelf") {
    return (
      <svg viewBox="0 0 900 450" xmlns="http://www.w3.org/2000/svg">
        <rect width="900" height="450" fill={c.paper} />
        <rect width="36" height="450" fill={band} />
        <LogoAt kit={kit} tone="color" x={820} y={80} size={110} />
        <text x="80" y="150" fill={c.ink} fontFamily={f.head} fontWeight={f.bold} fontSize={fitSize(name, 640, 84)}>
          {name}
        </text>
        <Lines lines={wrapText(r?.description ?? "", 46, 2)} x={80} y={215} size={30} anchor="start" fill={c.ink} fontFamily={f.body} opacity={0.75} />
        {allergens.length > 0 && (
          <text x="80" y="395" fill={c.ink} fontFamily={f.body} fontSize="26" opacity={0.85}>
            {t("Contains: {list}", { list: allergens.join(", ") })}
          </text>
        )}
        {price && (
          <text x="840" y="400" textAnchor="end" fill={c.accent} fontFamily={f.head} fontWeight={f.bold} fontSize="110">
            {price}
          </text>
        )}
      </svg>
    );
  }

  if (d.type === "grab") {
    return (
      <svg viewBox="0 0 750 750" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="10" width="730" height="730" rx="60" fill={c.paper} stroke={band} strokeWidth="14" />
        <LogoAt kit={kit} tone="color" x={375} y={120} size={140} />
        <Lines lines={wrapText(name, 16, 2)} x={375} y={270} size={64} gap={1.1} fill={c.ink} fontFamily={f.head} fontWeight={f.bold} />
        <Lines lines={wrapText(r?.description ?? "", 34, 2)} x={375} y={400} size={26} fill={c.ink} fontFamily={f.body} opacity={0.75} />
        {allergens.length > 0 ? (
          <text x="375" y="490" textAnchor="middle" fill={band} fontFamily={f.body} fontWeight={700} fontSize="26">
            {t("Contains: {list}", { list: allergens.join(", ") })}
          </text>
        ) : null}
        {d.dateLine && (
          <g fontFamily={f.body} fontSize="26" fill={c.ink}>
            <text x="90" y="600">{t("Made")}</text>
            <line x1="180" y1="604" x2="340" y2="604" stroke={c.ink} strokeWidth="2" />
            <text x="390" y="600">{t("Use by")}</text>
            <line x1="500" y1="604" x2="660" y2="604" stroke={c.ink} strokeWidth="2" />
          </g>
        )}
        {price && (
          <text x="375" y="690" textAnchor="middle" fill={c.accent} fontFamily={f.head} fontWeight={f.bold} fontSize="56">
            {price}
          </text>
        )}
      </svg>
    );
  }

  // Allergen card
  return (
    <svg viewBox="0 0 1200 1800" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="1800" fill={c.paper} />
      <rect width="1200" height="300" fill={band} />
      <text x="600" y="190" textAnchor="middle" fill={onColor(band, kit)} fontFamily={f.head} fontWeight={f.bold} fontSize="110">
        {t("Allergens")}
      </text>
      <Lines lines={wrapText(name, 20, 2)} x={600} y={470} size={96} gap={1.1} fill={c.ink} fontFamily={f.head} fontWeight={f.bold} />
      {allergens.length ? (
        allergens.slice(0, 8).map((a, i) => (
          <g key={a} transform={`translate(${i % 2 === 0 ? 150 : 630} ${700 + Math.floor(i / 2) * 170})`}>
            <rect width="420" height="130" rx="65" fill={c.accent} opacity="0.14" />
            <circle cx="65" cy="65" r="22" fill={c.accent} />
            <text x="115" y="84" fill={c.ink} fontFamily={f.body} fontWeight={700} fontSize="54">
              {a}
            </text>
          </g>
        ))
      ) : (
        <Lines lines={wrapText(t("No major allergens in the ingredients we use."), 26, 3)} x={600} y={800} size={60} fill={c.ink} fontFamily={f.body} />
      )}
      <Lines lines={wrapText(t("Made in a kitchen that also handles milk, nuts, gluten and soy. Ask us before ordering."), 44, 3)} x={600} y={1500} size={40} fill={c.ink} fontFamily={f.body} opacity={0.75} />
      <LogoAt kit={kit} tone="color" x={600} y={1690} size={150} />
    </svg>
  );
}

// ── Signs ────────────────────────────────────────────────────────────────

/** Wi-Fi join code: phones that scan it offer to join the network. */
function wifiQr(network: string, password: string) {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
  const q = qrcode(0, "M");
  q.addData(`WIFI:T:${password ? "WPA" : "nopass"};S:${esc(network)};P:${esc(password)};;`, "Byte");
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { d, n };
}

const CHALK = { bg: "#262c2e", frame: "#8a6a4a", text: "#f3efe6", accent: "#f2c66d" };

export function SignArt({
  kit,
  d,
  mascot,
  rows,
}: {
  kit: BrandKit;
  d: DesignData<"sign">;
  mascot: MascotSettings | null;
  /** Items for the specials board. */
  rows: MenuRecipe[];
}) {
  const t = useT();
  const f = fontsOf(kit);
  const c = kit.colors;
  const chalk = d.theme === "chalk";
  const bg = chalk ? CHALK.bg : d.theme === "brand" ? c.primary : c.paper;
  const fg = chalk ? CHALK.text : onColor(bg, kit);
  const accent = chalk ? CHALK.accent : d.theme === "brand" ? c.secondary : c.accent;
  const titleFont = chalk ? FONT_FAMILY.caveat : f.head;
  const titleWeight = chalk ? 700 : f.bold;
  const bodyFont = chalk ? FONT_FAMILY.caveat : f.body;
  const logoTone = chalk || d.theme === "brand" ? "reverse" : "color";
  const lines = d.body.split("\n").map((l) => l.trim()).filter(Boolean);
  const show = d.mascot ? mascot : null;

  if (d.type === "wifi") {
    const qr = wifiQr(d.network || "Guest", d.password);
    return (
      <svg viewBox="0 0 1200 900" xmlns="http://www.w3.org/2000/svg">
        <rect width="1200" height="900" rx="40" fill={bg} />
        {chalk && <rect x="18" y="18" width="1164" height="864" rx="28" fill="none" stroke={CHALK.frame} strokeWidth="22" />}
        <LogoAt kit={kit} tone={logoTone} x={180} y={170} size={180} />
        <text x="90" y="400" fill={fg} fontFamily={titleFont} fontWeight={titleWeight} fontSize={fitSize(d.title || "Wi-Fi", 580, 120)}>
          {d.title || "Wi-Fi"}
        </text>
        <text x="90" y="510" fill={fg} fontFamily={bodyFont} fontSize="40" opacity="0.7">{t("Network")}</text>
        <text x="90" y="575" fill={fg} fontFamily={bodyFont} fontWeight={700} fontSize={fitSize(d.network || "Guest", 560, 60)}>
          {d.network || "Guest"}
        </text>
        <text x="90" y="680" fill={fg} fontFamily={bodyFont} fontSize="40" opacity="0.7">{t("Password")}</text>
        <text x="90" y="745" fill={fg} fontFamily={bodyFont} fontWeight={700} fontSize={fitSize(d.password || t("No password"), 560, 60)}>
          {d.password || t("No password")}
        </text>
        <rect x="720" y="170" width="400" height="400" rx="24" fill="#ffffff" />
        <g transform={`translate(745 195) scale(${350 / qr.n})`}>
          <path d={qr.d} fill="#111111" />
        </g>
        <text x="920" y="640" textAnchor="middle" fill={fg} fontFamily={bodyFont} fontSize="38">
          {t("Scan to join")}
        </text>
        {show && <MascotAt mascot={show} x={1020} y={770} size={190} mood="cheer" />}
      </svg>
    );
  }

  const big = d.type === "aframe";
  const W = big ? 1600 : 1200;
  const H = big ? 2400 : 1800;
  const items =
    d.type === "specials"
      ? rows.slice(0, 7).map((r) => ({ name: r.name, price: money(fromPrice(r)) }))
      : lines.map((l) => ({ name: l, price: "" }));
  const titleLines = wrapText(d.title || (d.type === "specials" ? t("Today's specials") : kit.name), big ? 14 : 16, 3);
  const titleSize = big ? 190 : 130;
  const listTop = (big ? 560 : 420) + titleLines.length * titleSize * 1.05;
  const rowH = big ? 190 : 150;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={W} height={H} fill={bg} />
      {chalk && (
        <>
          <rect x="30" y="30" width={W - 60} height={H - 60} fill="none" stroke={CHALK.frame} strokeWidth={big ? 60 : 44} />
          <rect x="70" y="70" width={W - 140} height={H - 140} fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="6" />
        </>
      )}
      {!chalk && <rect x="60" y="60" width={W - 120} height={H - 120} rx="30" fill="none" stroke={accent} strokeWidth="6" opacity="0.6" />}
      <LogoAt kit={kit} tone={logoTone} x={W / 2} y={big ? 300 : 230} size={big ? 260 : 200} />
      <Lines lines={titleLines} x={W / 2} y={(big ? 560 : 430) + titleSize * 0.4} size={titleSize} gap={1.05} fill={fg} fontFamily={titleFont} fontWeight={titleWeight} />
      {items.length === 0 && d.type === "specials" && (
        <Lines lines={wrapText(t("Add featured items to a menu that's on today and they'll show here."), 30, 3)} x={W / 2} y={listTop + 80} size={big ? 64 : 48} fill={fg} fontFamily={bodyFont} opacity={0.7} />
      )}
      {items.map((it, i) => {
        const y = listTop + 80 + i * rowH;
        return it.price ? (
          <g key={i}>
            <text x={big ? 180 : 140} y={y} fill={fg} fontFamily={bodyFont} fontWeight={700} fontSize={fitSize(it.name, W * 0.6, big ? 96 : 70)}>
              {it.name}
            </text>
            <text x={W - (big ? 180 : 140)} y={y} textAnchor="end" fill={accent} fontFamily={titleFont} fontWeight={titleWeight} fontSize={big ? 96 : 70}>
              {it.price}
            </text>
          </g>
        ) : (
          <text key={i} x={W / 2} y={y} textAnchor="middle" fill={i % 2 ? accent : fg} fontFamily={bodyFont} fontWeight={700} fontSize={fitSize(it.name, W * 0.8, big ? 110 : 76)}>
            {it.name}
          </text>
        );
      })}
      {show && <MascotAt mascot={show} x={W - (big ? 260 : 200)} y={H - (big ? 300 : 230)} size={big ? 380 : 280} mood="cheer" />}
      {kit.contact.instagram && (
        <text x={big ? 180 : 140} y={H - (big ? 180 : 130)} fill={fg} fontFamily={f.body} fontSize={big ? 52 : 38} opacity="0.75">
          @{kit.contact.instagram.replace(/^@/, "")}
        </text>
      )}
    </svg>
  );
}

// ── Social ───────────────────────────────────────────────────────────────

export function SocialArt({ kit, d, menu, mascot, uid }: { kit: BrandKit; d: DesignData<"social">; menu: MenuRecipe[]; mascot: MascotSettings | null; uid: string }) {
  const f = fontsOf(kit);
  const c = kit.colors;
  const story = d.format === "story";
  const W = 1080;
  const H = story ? 1920 : 1080;
  const r = pickRecipe(menu, d.recipeId);
  const headline = d.headline || r?.name || kit.name;
  const subhead = d.subhead || r?.description || "";
  const price = d.price || money(fromPrice(r));
  const bg = c[d.color];
  const fg = onColor(bg, kit);
  const photoH = story ? 1000 : 520;
  const top = d.photo ? photoH + (story ? 120 : 80) : story ? 520 : 260;
  const headLines = wrapText(headline, story ? 14 : 18, 3);
  const headSize = story ? 130 : 104;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={`${uid}-photo`}>
          <rect width={W} height={photoH} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill={bg} />
      {!d.photo && (
        <>
          <circle cx={W - 120} cy={story ? 300 : 140} r={story ? 360 : 260} fill={c.secondary} opacity="0.35" />
          <circle cx={90} cy={H - 120} r={story ? 260 : 180} fill={c.accent} opacity="0.25" />
        </>
      )}
      {d.photo && (
        <image href={`/api/uploads/${d.photo}`} width={W} height={photoH} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${uid}-photo)`} />
      )}
      {d.eyebrow && (
        <text x="80" y={top} fill={fg} fontFamily={f.body} fontWeight={700} fontSize={story ? 46 : 38} letterSpacing="6">
          {d.eyebrow.toUpperCase()}
        </text>
      )}
      <Lines lines={headLines} x={80} y={top + headSize * 1.1} size={headSize} gap={1.02} anchor="start" fill={fg} fontFamily={f.head} fontWeight={f.bold} />
      <Lines
        lines={wrapText(subhead, story ? 34 : 44, 3)}
        x={80}
        y={top + headSize * 1.1 + headLines.length * headSize * 1.02 + (story ? 50 : 30)}
        size={story ? 46 : 38}
        anchor="start"
        fill={fg}
        fontFamily={f.body}
        opacity={0.85}
      />
      {price && (
        <g transform={`translate(80 ${H - (story ? 330 : 190)})`}>
          <rect width={Math.max(220, price.length * 48 + 80)} height={story ? 130 : 110} rx={story ? 65 : 55} fill={c.accent} />
          <text x={Math.max(220, price.length * 48 + 80) / 2} y={story ? 88 : 75} textAnchor="middle" fill={onColor(c.accent, kit)} fontFamily={f.head} fontWeight={f.bold} fontSize={story ? 72 : 60}>
            {price}
          </text>
        </g>
      )}
      {d.mascot && mascot && <MascotAt mascot={mascot} x={W - (story ? 250 : 200)} y={H - (story ? 380 : 230)} size={story ? 420 : 320} mood="cheer" />}
      <LogoAt kit={kit} tone={toneOn(bg)} x={story ? W / 2 : W - 110} y={story ? H - 110 : 110} size={story ? 150 : 130} />
    </svg>
  );
}
