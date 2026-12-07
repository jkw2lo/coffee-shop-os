import type { MascotMood, MascotSettings } from "@/lib/mascot";

const INK = "#3b2a20";
const shade = (c: string, pct: number) => `color-mix(in oklch, ${c} ${100 - pct}%, black)`;
const tint = (c: string, pct: number) => `color-mix(in oklch, ${c} ${100 - pct}%, white)`;

type Geometry = { faceX: number; faceY: number; top: number; neck: number; earY: number; halfWidth: number };

function bodyFor({ kind, color }: { kind: MascotSettings["kind"]; color: string }): { art: React.ReactNode; g: Geometry } {
  const line = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (kind) {
    case "bean":
      return {
        g: { faceX: 58, faceY: 72, top: 32, neck: 104, earY: 68, halfWidth: 34 },
        art: (
          <>
            <ellipse cx="60" cy="70" rx="34" ry="40" fill={color} {...line} transform="rotate(-12 60 70)" />
            <path d="M84 40 C 72 58, 90 82, 76 104" fill="none" stroke={shade(color, 30)} strokeWidth="3" strokeLinecap="round" />
          </>
        ),
      };
    case "cat":
      return {
        g: { faceX: 60, faceY: 74, top: 38, neck: 106, earY: 70, halfWidth: 36 },
        art: (
          <>
            <path d="M28 56 L 34 24 L 54 42 Z" fill={color} {...line} />
            <path d="M92 56 L 86 24 L 66 42 Z" fill={color} {...line} />
            <path d="M33 33 L 36 48 L 46 42 Z M87 33 L 84 48 L 74 42 Z" fill={tint("#f4a6b8", 10)} />
            <circle cx="60" cy="72" r="36" fill={color} {...line} />
            <path d="M24 78 h14 M24 86 h14 M82 78 h14 M82 86 h14" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          </>
        ),
      };
    case "muffin":
      return {
        g: { faceX: 60, faceY: 64, top: 30, neck: 110, earY: 60, halfWidth: 38 },
        art: (
          <>
            <path d="M30 78 h60 l-7 30 h-46 z" fill={tint(color, 35)} {...line} />
            <path d="M42 80 l3 27 M54 80 l1 27 M66 80 l-1 27 M78 80 l-3 27" stroke={shade(color, 15)} strokeWidth="2" />
            <path d="M24 80 C 18 50, 40 30, 60 30 C 80 30, 102 50, 96 80 Z" fill={color} {...line} />
            <circle cx="40" cy="48" r="2.5" fill={INK} />
            <circle cx="80" cy="46" r="2.5" fill={INK} />
            <circle cx="62" cy="38" r="2.5" fill={INK} />
          </>
        ),
      };
    default:
      return {
        g: { faceX: 58, faceY: 78, top: 40, neck: 108, earY: 74, halfWidth: 32 },
        art: (
          <>
            <path d="M90 62 h6 a12 12 0 0 1 0 24 h-8" fill="none" {...line} strokeWidth="5" stroke={INK} />
            <path d="M90 62 h6 a12 12 0 0 1 0 24 h-8" fill="none" stroke={color} strokeWidth="2" />
            <path d="M28 52 h60 l-6 52 a6 6 0 0 1 -6 5 h-36 a6 6 0 0 1 -6 -5 z" fill={color} {...line} />
            <rect x="24" y="44" width="68" height="12" rx="6" fill={tint(color, 45)} {...line} />
            <path d="M48 36 c-4 -5 4 -8 0 -14 M62 36 c-4 -5 4 -8 0 -14" fill="none" stroke={shade(color, 10)} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          </>
        ),
      };
  }
}

function Face({ x, y, mood }: { x: number; y: number; mood: MascotMood }) {
  const eye = { stroke: INK, strokeWidth: 2.5, strokeLinecap: "round" as const, fill: "none" };
  return (
    <g>
      <ellipse cx={x - 17} cy={y + 6} rx="5" ry="3" fill="#f4a6b8" opacity="0.7" />
      <ellipse cx={x + 17} cy={y + 6} rx="5" ry="3" fill="#f4a6b8" opacity="0.7" />
      {mood === "cheer" ? (
        <>
          <path d={`M${x - 14} ${y - 2} q4 -6 8 0`} {...eye} />
          <path d={`M${x + 6} ${y - 2} q4 -6 8 0`} {...eye} />
          <path d={`M${x - 8} ${y + 4} q8 12 16 0 z`} fill={INK} />
        </>
      ) : mood === "sleepy" ? (
        <>
          <path d={`M${x - 14} ${y - 2} h8 M${x + 6} ${y - 2} h8`} {...eye} />
          <circle cx={x} cy={y + 7} r="2.5" fill={INK} />
          <text x={x + 22} y={y - 14} fontSize="10" fontWeight="700" fill={INK} opacity="0.6">
            z
          </text>
          <text x={x + 28} y={y - 22} fontSize="8" fontWeight="700" fill={INK} opacity="0.5">
            z
          </text>
        </>
      ) : mood === "worried" ? (
        <>
          <circle cx={x - 10} cy={y - 1} r="3.2" fill={INK} />
          <circle cx={x + 10} cy={y - 1} r="3.2" fill={INK} />
          <path d={`M${x - 15} ${y - 10} l8 3 M${x + 15} ${y - 10} l-8 3`} {...eye} strokeWidth={2} />
          <path d={`M${x - 6} ${y + 9} q3 -3 6 0 q3 3 6 0`} {...eye} strokeWidth={2} />
        </>
      ) : (
        <>
          <circle cx={x - 10} cy={y - 1} r="3.4" fill={INK} />
          <circle cx={x + 10} cy={y - 1} r="3.4" fill={INK} />
          <circle cx={x - 9} cy={y - 2.2} r="1" fill="white" />
          <circle cx={x + 11} cy={y - 2.2} r="1" fill="white" />
          <path d={`M${x - 6} ${y + 5} q6 6 12 0`} {...eye} />
        </>
      )}
    </g>
  );
}

function Accessory({ kind, g, color }: { kind: MascotSettings["accessory"]; g: Geometry; color: string }) {
  const line = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const cx = 60;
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
          <rect x={cx - 18} y={g.top - 6} width="36" height="12" rx="2" fill="white" {...line} />
          <path d={`M${cx - 20} ${g.top - 6} c-10 -4 -6 -20 6 -16 c2 -12 26 -12 28 0 c12 -4 16 12 6 16 z`} fill="white" {...line} />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" {...line}>
          <circle cx={g.faceX - 10} cy={g.faceY - 1} r="8" fill="white" fillOpacity="0.25" />
          <circle cx={g.faceX + 10} cy={g.faceY - 1} r="8" fill="white" fillOpacity="0.25" />
          <path d={`M${g.faceX - 2} ${g.faceY - 2} h4`} />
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
          <rect x={cx - 26} y={g.faceY + 16} width="52" height="10" rx="5" fill="#2f6190" {...line} />
          <path d={`M${cx + 12} ${g.faceY + 24} l4 16 l8 -2 l-4 -14`} fill="#2f6190" {...line} />
          <path d={`M${cx - 18} ${g.faceY + 18} v6 M${cx - 8} ${g.faceY + 18} v6 M${cx + 2} ${g.faceY + 18} v6`} stroke={tint(color, 60)} strokeWidth="2" />
        </g>
      );
    default:
      return null;
  }
}

/** The shop mascot as an SVG. */
export function Mascot({
  settings,
  mood = "happy",
  className,
  title,
}: {
  settings: Pick<MascotSettings, "kind" | "color" | "accessory">;
  mood?: MascotMood;
  className?: string;
  title?: string;
}) {
  const { art, g } = bodyFor({ kind: settings.kind, color: settings.color });
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={title}>
      <ellipse cx="60" cy="114" rx="30" ry="4" fill="black" opacity="0.08" />
      {art}
      <Face x={g.faceX} y={g.faceY} mood={mood} />
      <Accessory kind={settings.accessory} g={g} color={settings.color} />
    </svg>
  );
}
