/** The shop's mascot: a little coworker that greets the team on Today. */

export const MASCOT_KINDS = ["cup", "bean", "cat", "muffin"] as const;
export type MascotKind = (typeof MASCOT_KINDS)[number];

export const MASCOT_ACCESSORIES = ["none", "beanie", "bow", "chef", "glasses", "headphones", "scarf"] as const;
export type MascotAccessory = (typeof MASCOT_ACCESSORIES)[number];

/** How the mascot is drawn. Hand-drawn is the default. */
export const MASCOT_STYLES = ["doodle", "sticker", "flat"] as const;
export type MascotStyle = (typeof MASCOT_STYLES)[number];

export const MASCOT_STYLE_LABELS: Record<MascotStyle, string> = {
  doodle: "Hand-drawn",
  sticker: "Sticker",
  flat: "Soft flat",
};

export const MASCOT_COLORS = ["#c8946a", "#f2d0a4", "#9bc59d", "#f4a6b8", "#9ec5e8", "#f6c453", "#b9a2e3", "#e8e2d6"] as const;

export type MascotMood = "happy" | "cheer" | "sleepy" | "worried";

export type MascotSettings = {
  enabled: boolean;
  name: string;
  kind: MascotKind;
  color: string;
  accessory: MascotAccessory;
  style: MascotStyle;
};

export const MASCOT_KEY = "mascot";
export const DEFAULT_MASCOT: MascotSettings = {
  enabled: true,
  name: "Bean",
  kind: "cup",
  color: MASCOT_COLORS[0],
  accessory: "beanie",
  style: "doodle",
};

export const MASCOT_LABELS: Record<MascotKind | MascotAccessory, string> = {
  cup: "Coffee cup",
  bean: "Coffee bean",
  cat: "Café cat",
  muffin: "Muffin",
  none: "Nothing",
  beanie: "Beanie",
  bow: "Bow",
  chef: "Chef's hat",
  glasses: "Glasses",
  headphones: "Headphones",
  scarf: "Scarf",
};

export function readMascot(raw: unknown): MascotSettings {
  const v = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled: v.enabled !== false,
    name: typeof v.name === "string" && v.name.trim() ? v.name.trim().slice(0, 24) : DEFAULT_MASCOT.name,
    kind: MASCOT_KINDS.includes(v.kind as MascotKind) ? (v.kind as MascotKind) : DEFAULT_MASCOT.kind,
    color: typeof v.color === "string" && /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : DEFAULT_MASCOT.color,
    accessory: MASCOT_ACCESSORIES.includes(v.accessory as MascotAccessory)
      ? (v.accessory as MascotAccessory)
      : DEFAULT_MASCOT.accessory,
    style: MASCOT_STYLES.includes(v.style as MascotStyle) ? (v.style as MascotStyle) : DEFAULT_MASCOT.style,
  };
}

export type ShopPulse = {
  hour: number;
  checklistsDue: number;
  checklistsLate: number;
  checklistsDone: number;
  checklistsTotal: number;
  lowStock: number;
  ordersDue: number;
  problems: number;
};

/**
 * What the mascot says and how it looks, from what's happening in the shop.
 * Returns English text plus values; the caller translates.
 */
/** Greetings that depend on a count, as one/many pairs (translated where shown). */
export const MASCOT_COUNTED_LINES = {
  late: { one: "Psst, {name}: a checklist is running late.", many: "Psst, {name}: {n} checklists are running late." },
  problems: { one: "A machine needs some love. There's a problem reported.", many: "Some machines need love: {n} problems reported." },
  orders: { one: "Don't forget: one order is due today.", many: "Don't forget: {n} orders are due today." },
  due: { one: "One checklist to go, {name}. You've got this.", many: "{n} checklists to go, {name}. You've got this." },
  low: { one: "One item is running low. I'm keeping an eye on it.", many: "{n} items are running low. I'm keeping an eye on them." },
} as const;

export function mascotLine(p: ShopPulse, name: string): { mood: MascotMood; text: string; vars: Record<string, string | number> } {
  const vars = { name, n: 0 };
  if (p.checklistsLate > 0) return { mood: "worried", text: p.checklistsLate === 1 ? MASCOT_COUNTED_LINES.late.one : MASCOT_COUNTED_LINES.late.many, vars: { ...vars, n: p.checklistsLate } };
  if (p.problems > 0) return { mood: "worried", text: p.problems === 1 ? MASCOT_COUNTED_LINES.problems.one : MASCOT_COUNTED_LINES.problems.many, vars: { ...vars, n: p.problems } };
  if (p.checklistsTotal > 0 && p.checklistsDone === p.checklistsTotal) return { mood: "cheer", text: "Every checklist is done today. Nice work, team!", vars };
  if (p.hour < 7) return { mood: "sleepy", text: "Early start, {name}. Coffee first, then the opening list.", vars };
  if (p.ordersDue > 0) return { mood: "happy", text: p.ordersDue === 1 ? MASCOT_COUNTED_LINES.orders.one : MASCOT_COUNTED_LINES.orders.many, vars: { ...vars, n: p.ordersDue } };
  if (p.checklistsDue > 0) return { mood: "happy", text: p.checklistsDue === 1 ? MASCOT_COUNTED_LINES.due.one : MASCOT_COUNTED_LINES.due.many, vars: { ...vars, n: p.checklistsDue } };
  if (p.lowStock > 0) return { mood: "happy", text: p.lowStock === 1 ? MASCOT_COUNTED_LINES.low.one : MASCOT_COUNTED_LINES.low.many, vars: { ...vars, n: p.lowStock } };
  if (p.hour >= 21) return { mood: "sleepy", text: "Long day, {name}. Lights off, alarm on, home you go.", vars };
  return { mood: "happy", text: "All calm here, {name}. Enjoy the shift!", vars };
}

/** Things the mascot says when tapped. */
export const MASCOT_CHATTER = [
  "Remember to drink some water too!",
  "Smells like fresh coffee in here.",
  "You're doing great.",
  "Wipe the steam wand, please and thank you.",
  "Is it time for a pastry? Asking for a friend.",
  "Every perfect shot starts with a clean portafilter.",
];
