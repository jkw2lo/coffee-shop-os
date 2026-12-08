import type { MascotMood, MascotSettings, MascotStyle } from "@/core/mascot";

const INK = "#3b2a20";
const PINK = "#f4a6b8";
const shade = (c: string, pct: number) => `color-mix(in oklch, ${c} ${100 - pct}%, black)`;
const tint = (c: string, pct: number) => `color-mix(in oklch, ${c} ${100 - pct}%, white)`;

/** Where the face and accessories go on each character, in the 120×120 box. */
type Geometry = { cx: number; faceX: number; faceY: number; top: number; earY: number; halfWidth: number; neck: number };

type Tone = "body" | "light" | "dark" | "pink";
type Shape = { d: string; tone: Tone; outline?: boolean } | { ellipse: [number, number, number, number, number]; tone: Tone; outline?: boolean };
type Character = {
  g: Geometry;
  /** A tube drawn as a thick line, e.g. a cup handle. */
  tube?: { d: string; width: number };
  shapes: Shape[];
  /** The shaded side, drawn over the body. */
  shadow?: string;
  /** Thin detail lines: a bean's crease, a muffin's wrapper ribs, whiskers. */
  details?: string;
  steam?: string;
};

const CHARACTERS: Record<MascotSettings["kind"], Character> = {
  cup: {
    g: { cx: 56, faceX: 56, faceY: 74, top: 34, earY: 74, halfWidth: 36, neck: 112 },
    tube: { d: "M92 60 C114 60 114 94 89 93", width: 5 },
    shapes: [
      { d: "M18 46 L94 46 L88 104 Q87 112 79 112 L33 112 Q25 112 24 104 Z", tone: "body" },
      { d: "M20 34 H92 A8 8 0 0 1 92 50 H20 A8 8 0 0 1 20 34 Z", tone: "light" },
    ],
    shadow: "M76 50 L93 50 L88 104 Q87 112 79 112 L69 112 Z",
    steam: "M50 30 c-6 -7 6 -11 0 -18 M62 29 c-4 -5 4 -8 0 -13",
  },
  bean: {
    g: { cx: 58, faceX: 52, faceY: 70, top: 30, earY: 66, halfWidth: 34, neck: 108 },
    shapes: [{ ellipse: [58, 68, 34, 42, -12], tone: "body" }],
    shadow: "M82 32 C70 54 88 80 74 106 C90 100 97 82 95 62 C94 46 90 36 82 32 Z",
    details: "M82 32 C70 54 88 80 74 106",
  },
  cat: {
    g: { cx: 60, faceX: 60, faceY: 74, top: 36, earY: 72, halfWidth: 38, neck: 110 },
    shapes: [
      { d: "M28 58 L32 20 L58 42 Z", tone: "body" },
      { d: "M92 58 L88 20 L62 42 Z", tone: "body" },
      { d: "M34 30 L37 48 L49 42 Z", tone: "pink", outline: false },
      { d: "M86 30 L83 48 L71 42 Z", tone: "pink", outline: false },
      { ellipse: [60, 72, 38, 38, 0], tone: "body" },
    ],
    shadow: "M60 34 A38 38 0 0 1 60 110 A28 38 0 0 0 60 34 Z",
    details: "M16 76 h15 M17 85 h14 M89 76 h15 M89 85 h14",
  },
  muffin: {
    g: { cx: 60, faceX: 60, faceY: 58, top: 28, earY: 56, halfWidth: 38, neck: 84 },
    shapes: [
      { d: "M28 76 H92 L84 110 H36 Z", tone: "light" },
      { d: "M22 80 C16 46 40 26 60 26 C80 26 104 46 98 80 C86 86 34 86 22 80 Z", tone: "body" },
      { ellipse: [37, 50, 3, 2.4, 20], tone: "dark", outline: false },
      { ellipse: [84, 48, 3, 2.4, -20], tone: "dark", outline: false },
      { ellipse: [63, 34, 3, 2.4, 0], tone: "dark", outline: false },
    ],
    shadow: "M80 30 C96 40 104 56 98 80 C94 82 90 83 84 84 C92 66 90 44 80 30 Z",
    details: "M44 82 L46 108 M56 82 L56.5 108 M68 82 L67.5 108 M80 82 L76 108",
  },
};

type Look = {
  fill: Record<Tone, string>;
  line: string;
  width: number;
  shadow: string | null;
  detail: string;
};

function lookFor(style: MascotStyle, color: string): Look {
  if (style === "sticker") {
    return {
      fill: { body: color, light: tint(color, 50), dark: shade(color, 35), pink: PINK },
      line: "#4a2f22",
      width: 3,
      shadow: shade(color, 10),
      detail: "#4a2f22",
    };
  }
  if (style === "flat") {
    return {
      fill: { body: color, light: tint(color, 55), dark: shade(color, 35), pink: "#f29c8f" },
      line: "none",
      width: 0,
      shadow: shade(color, 12),
      detail: shade(color, 30),
    };
  }
  return {
    fill: { body: tint(color, 45), light: "#fbf3e6", dark: INK, pink: tint(PINK, 20) },
    line: INK,
    width: 2.4,
    shadow: "url(#mascot-hatch)",
    detail: INK,
  };
}

function Zs({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <path
      d={`M${x} ${y} h8 l-8 10 h8 M${x + 12} ${y - 11} h6 l-6 7 h6`}
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.75"
    />
  );
}

function Face({ style, mood, g, look, animated }: { style: MascotStyle; mood: MascotMood; g: Geometry; look: Look; animated: boolean }) {
  const x = g.faceX;
  const y = g.faceY;
  const ink = { stroke: INK, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const blink = animated ? "mascot-blink" : undefined;
  const gap = style === "doodle" ? 12 : style === "flat" ? 12 : 13;
  const cheekX = style === "flat" ? 21 : 24;

  const cheeks =
    style === "doodle" ? (
      <path
        d={`M${x - cheekX - 4} ${y + 11} l3 -3.5 M${x - cheekX} ${y + 12} l3 -3.5 M${x + cheekX - 3} ${y + 11} l3 -3.5 M${x + cheekX + 1} ${y + 12} l3 -3.5`}
        stroke="#d9806f"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    ) : style === "flat" ? (
      <>
        <circle cx={x - cheekX} cy={y + 7} r="4.2" fill={look.fill.pink} opacity="0.85" />
        <circle cx={x + cheekX} cy={y + 7} r="4.2" fill={look.fill.pink} opacity="0.85" />
      </>
    ) : (
      <>
        <ellipse cx={x - cheekX} cy={y + 10} rx="5.5" ry="3.2" fill={PINK} opacity="0.9" />
        <ellipse cx={x + cheekX} cy={y + 10} rx="5.5" ry="3.2" fill={PINK} opacity="0.9" />
      </>
    );

  const openEyes =
    style === "sticker" ? (
      <g className={blink}>
        {[-1, 1].map((s) => (
          <g key={s}>
            <ellipse cx={x + s * gap} cy={y} rx="5.8" ry="7.2" fill={INK} />
            <circle cx={x + s * gap + 2.4} cy={y - 3.4} r="2.2" fill="#fff" />
            <circle cx={x + s * gap - 2} cy={y + 3} r="1" fill="#fff" />
          </g>
        ))}
      </g>
    ) : style === "flat" ? (
      <g className={blink}>
        <ellipse cx={x - gap} cy={y - 1} rx="3.4" ry="4.8" fill={INK} />
        <ellipse cx={x + gap} cy={y - 1} rx="3.4" ry="4.8" fill={INK} />
      </g>
    ) : (
      <g className={blink}>
        <circle cx={x - gap} cy={y} r="2.9" fill={INK} />
        <circle cx={x + gap} cy={y} r="2.9" fill={INK} />
      </g>
    );

  const sparkle = (sx: number, sy: number, r: number) =>
    style === "doodle" ? (
      <path key={`${sx}${sy}`} d={`M${sx} ${sy - r} v${2 * r} M${sx - r} ${sy} h${2 * r}`} {...ink} strokeWidth="1.8" />
    ) : (
      <path
        key={`${sx}${sy}`}
        d={`M${sx} ${sy - r} l${r * 0.35} ${r * 0.65} l${r * 0.65} ${r * 0.35} l${-r * 0.65} ${r * 0.35} l${-r * 0.35} ${r * 0.65} l${-r * 0.35} ${-r * 0.65} l${-r * 0.65} ${-r * 0.35} l${r * 0.65} ${-r * 0.35} z`}
        fill="#f2b84b"
      />
    );

  if (mood === "cheer") {
    return (
      <g>
        {cheeks}
        <path d={`M${x - gap - 5} ${y + 2} q5 -8 10 0 M${x + gap - 5} ${y + 2} q5 -8 10 0`} {...ink} strokeWidth={style === "doodle" ? 2.2 : 2.8} />
        <path d={`M${x - 6} ${y + 6} q6 11 12 0 z`} fill={style === "doodle" ? INK : "#7a3b2e"} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {sparkle(x - g.halfWidth - 6, g.top + 2, 5)}
        {sparkle(x + g.halfWidth + 4, g.top - 8, 3.5)}
      </g>
    );
  }
  if (mood === "sleepy") {
    return (
      <g>
        {cheeks}
        <path d={`M${x - gap - 5} ${y} q5 4 10 0 M${x + gap - 5} ${y} q5 4 10 0`} {...ink} strokeWidth={style === "doodle" ? 2.2 : 2.6} />
        <ellipse cx={x} cy={y + 10} rx="2.4" ry="2.8" fill={INK} />
        <Zs x={x + g.halfWidth - 6} y={g.top - 14} color={INK} />
      </g>
    );
  }
  if (mood === "worried") {
    return (
      <g>
        {cheeks}
        <g className={blink}>
          <circle cx={x - gap} cy={y + 1} r={style === "sticker" ? 4 : 3} fill={INK} />
          <circle cx={x + gap} cy={y + 1} r={style === "sticker" ? 4 : 3} fill={INK} />
        </g>
        <path d={`M${x - gap - 5} ${y - 6} l9 -4 M${x + gap + 5} ${y - 6} l-9 -4`} {...ink} strokeWidth="2" />
        <path d={`M${x - 6} ${y + 11} q3 -3 6 0 q3 3 6 0`} {...ink} strokeWidth="2" />
        <path d={`M${x + g.halfWidth - 4} ${y - 14} q-4 6 0 8 q4 -2 0 -8 z`} fill="#9ec5e8" stroke={style === "flat" ? "none" : INK} strokeWidth="1.4" />
      </g>
    );
  }
  return (
    <g>
      {cheeks}
      {openEyes}
      {style === "sticker" ? (
        <path d={`M${x - 5} ${y + 10} q2.5 3 5 0 q2.5 3 5 0`} {...ink} strokeWidth="2.2" />
      ) : (
        <path d={`M${x - 5} ${y + 7} q5 ${style === "doodle" ? 5 : 4} 10 0`} {...ink} strokeWidth={style === "doodle" ? 2.2 : 2} />
      )}
    </g>
  );
}

function Accessory({ kind, g, color, look }: { kind: MascotSettings["accessory"]; g: Geometry; color: string; look: Look }) {
  const line = look.width
    ? { stroke: look.line, strokeWidth: look.width, strokeLinejoin: "round" as const, strokeLinecap: "round" as const }
    : { stroke: "none" };
  const cx = g.cx;
  switch (kind) {
    case "beanie":
      return (
        <g>
          <path d={`M${cx - 26} ${g.top + 6} C ${cx - 24} ${g.top - 22}, ${cx + 24} ${g.top - 22}, ${cx + 26} ${g.top + 6} Z`} fill="#d9572b" {...line} />
          <rect x={cx - 28} y={g.top} width="56" height="9" rx="4" fill="#f2efe9" {...line} />
          <circle cx={cx} cy={g.top - 17} r="6" fill="#f2efe9" {...line} />
        </g>
      );
    case "bow":
      return (
        <g transform={`translate(${cx + 18} ${g.top + 2})`}>
          <path d="M0 0 L -12 -8 L -12 8 Z M0 0 L 12 -8 L 12 8 Z" fill="#e85d8a" {...line} />
          <circle r="3.5" fill="#e85d8a" {...line} />
        </g>
      );
    case "chef":
      return (
        <g>
          <rect x={cx - 18} y={g.top - 6} width="36" height="12" rx="2" fill="#fff" {...line} />
          <path d={`M${cx - 20} ${g.top - 6} c-10 -4 -6 -20 6 -16 c2 -12 26 -12 28 0 c12 -4 16 12 6 16 z`} fill="#fff" {...line} />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
          <circle cx={g.faceX - 12} cy={g.faceY} r="8" fill="#fff" fillOpacity="0.25" />
          <circle cx={g.faceX + 12} cy={g.faceY} r="8" fill="#fff" fillOpacity="0.25" />
          <path d={`M${g.faceX - 4} ${g.faceY - 1} h8`} />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path d={`M${cx - g.halfWidth + 2} ${g.earY} C ${cx - g.halfWidth} ${g.top - 18}, ${cx + g.halfWidth} ${g.top - 18}, ${cx + g.halfWidth - 2} ${g.earY}`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <rect x={cx - g.halfWidth - 6} y={g.earY - 8} width="12" height="18" rx="5" fill="#475569" {...line} />
          <rect x={cx + g.halfWidth - 6} y={g.earY - 8} width="12" height="18" rx="5" fill="#475569" {...line} />
        </g>
      );
    case "scarf":
      return (
        <g>
          <rect x={cx - 27} y={g.faceY + 18} width="54" height="10" rx="5" fill="#2f6190" {...line} />
          <path d={`M${cx + 12} ${g.faceY + 26} l4 16 l8 -2 l-4 -14`} fill="#2f6190" {...line} />
          <path d={`M${cx - 18} ${g.faceY + 20} v6 M${cx - 8} ${g.faceY + 20} v6 M${cx + 2} ${g.faceY + 20} v6`} stroke={tint(color, 60)} strokeWidth="2" />
        </g>
      );
    default:
      return null;
  }
}

/**
 * The shop mascot as an SVG, in one of three art styles. With `animated` it
 * blinks, bobs and steams (and holds still for people who prefer less motion).
 */
export function Mascot({
  settings,
  mood = "happy",
  className,
  title,
  animated = false,
  box,
}: {
  settings: Pick<MascotSettings, "kind" | "color" | "accessory"> & { style?: MascotStyle };
  mood?: MascotMood;
  className?: string;
  title?: string;
  animated?: boolean;
  /** Position when drawn inside another SVG, e.g. a sticker or sign. */
  box?: { x: number; y: number; width: number; height: number };
}) {
  const style = settings.style ?? "doodle";
  const ch = CHARACTERS[settings.kind];
  const look = lookFor(style, settings.color);
  const outline = (s: Shape) =>
    s.outline === false || !look.width ? { stroke: "none" } : { stroke: look.line, strokeWidth: look.width, strokeLinejoin: "round" as const };

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={title} {...box}>
      <defs>
        {style === "doodle" && (
          <>
            <filter id="mascot-wobble" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <pattern id="mascot-hatch" width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
              <line x1="0" y1="0" x2="0" y2="4.5" stroke={INK} strokeWidth="1.1" opacity="0.55" />
            </pattern>
          </>
        )}
        {style === "sticker" && (
          <filter id="mascot-sticker" x="-15%" y="-15%" width="130%" height="130%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="grown" />
            <feFlood floodColor="#ffffff" />
            <feComposite in2="grown" operator="in" result="edge" />
            <feMerge>
              <feMergeNode in="edge" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>
      <ellipse cx={ch.g.cx} cy="115" rx="30" ry="3.5" fill="black" opacity="0.08" />
      <g className={animated ? "mascot-idle" : undefined}>
        <g filter={style === "doodle" ? "url(#mascot-wobble)" : style === "sticker" ? "url(#mascot-sticker)" : undefined}>
          {ch.tube && (
            <>
              {look.width > 0 && <path d={ch.tube.d} fill="none" stroke={look.line} strokeWidth={ch.tube.width + look.width * 2} strokeLinecap="round" />}
              <path d={ch.tube.d} fill="none" stroke={look.fill.body} strokeWidth={look.width ? ch.tube.width : ch.tube.width + 3} strokeLinecap="round" />
            </>
          )}
          {ch.shapes.map((s, i) =>
            "ellipse" in s ? (
              <ellipse
                key={i}
                cx={s.ellipse[0]}
                cy={s.ellipse[1]}
                rx={s.ellipse[2]}
                ry={s.ellipse[3]}
                transform={s.ellipse[4] ? `rotate(${s.ellipse[4]} ${s.ellipse[0]} ${s.ellipse[1]})` : undefined}
                fill={look.fill[s.tone]}
                {...outline(s)}
              />
            ) : (
              <path key={i} d={s.d} fill={look.fill[s.tone]} {...outline(s)} />
            ),
          )}
          {ch.shadow && look.shadow && style !== "sticker" && <path d={ch.shadow} fill={look.shadow} />}
          {ch.details && (
            <path d={ch.details} fill="none" stroke={look.detail} strokeWidth={style === "flat" ? 2 : 1.8} strokeLinecap="round" opacity={style === "flat" ? 0.7 : 1} />
          )}
          {ch.steam && (
            <path
              className={animated ? "mascot-steam" : undefined}
              d={ch.steam}
              fill="none"
              stroke={look.width ? look.line : look.fill.dark}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}
          <Face style={style} mood={mood} g={ch.g} look={look} animated={animated} />
          <Accessory kind={settings.accessory} g={ch.g} color={settings.color} look={look} />
        </g>
      </g>
    </svg>
  );
}
