import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALLERGENS, ITEM_CATEGORY_LABELS, RECIPE_TYPE_LABELS, RECIPE_TYPE_PLURAL } from "@/core/recipes/constants";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/permissions";
import { NAV_ITEMS } from "@/components/shell/nav-config";
import { HELP } from "@/core/help";
import { GUIDE_TIPS } from "@/core/guide-tips";
import { FEATURES, MODES } from "@/core/features";
import { COLOR_ROLE_LABELS, FONT_LABELS, FONT_PAIRS, LOGO_STYLE_LABELS, PALETTES } from "@/core/brand/kit";
import { DESIGN_INFO, PATTERNS } from "@/core/brand/designs";
import { MILESTONES } from "@/core/features";
import { RECIPE_TEMPLATES, TEMPLATE_GROUPS, TEMPLATE_ITEMS } from "@/core/setup/recipe-templates";
import { STARTER_CHECKLISTS } from "@/core/setup/starter-checklists";
import { STARTER_PROCEDURES } from "@/core/setup/starter-procedures";
import { WEEKDAY_LABELS } from "@/core/stock/format";
import { COMPLIANCE_KIND_LABELS, EQUIPMENT_KIND_LABELS, EXPIRY_LABEL } from "@/core/equipment/labels";
import { STATUS_LABEL } from "@/core/inventory/format";
import { MASCOT_CHATTER, MASCOT_COUNTED_LINES } from "@/core/mascot";
import { ATTENTION_TEXT } from "@/lib/today";
import { extraStrings } from "./extra-strings";
import { zhCN } from "./zh-CN";

const SRC = path.join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return /\.(tsx?|ts)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const unescape = (s: string) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");

/** English strings passed to t(), rich(t()), <Tr text="…"> or <AuthFrame title="…">. */
export function translatableStrings(): Map<string, string> {
  const found = new Map<string, string>();
  const patterns = [
    /\b(?:t|tr)\(\s*"((?:[^"\\]|\\.)*)"/g,
    /\b(?:t|tr)\(\s*'((?:[^'\\]|\\.)*)'/g,
    /\b(?:t|tr)\(\s*`((?:[^`\\$]|\\.)*)`/g,
    /<Tr\s+text="((?:[^"\\]|\\.)*)"/g,
    /<Tr\s+text=\{"((?:[^"\\]|\\.)*)"/g,
    /<AuthFrame[^>]*?\btitle="([^"]*)"/g,
    /<AuthFrame[^>]*?\bsubtitle="([^"]*)"/g,
  ];
  // Text that's shown through a variable: option and tab labels, label tables,
  // messages set in state, and errors returned by server actions.
  const shownLater = [
    /\blabel: "((?:[^"\\]|\\.)*[A-Za-z](?:[^"\\]|\\.)*)"/g,
    /\b(?:error|text): "([A-Z](?:[^"\\]|\\.)*)"/g,
    /\bset(?:Error|Message)\(\s*"([A-Z](?:[^"\\]|\\.)*)"/g,
    /\?\? "([A-Z](?:[^"\\]|\\.)*)"/g,
    /new (?:Error|RecipeSaveError)\("([A-Z](?:[^"\\]|\\.)*)"\)/g,
    /z\.\w+\([^)"]*"([A-Z](?:[^"\\]|\\.)*)"/g,
    /\.(?:min|max|regex|refine|email|positive|nonnegative|int|uuid)\([^"()]*"([A-Z](?:[^"\\]|\\.)*)"/g,
    /message: "([A-Z](?:[^"\\]|\\.)*)"/g,
    /return \{ ok: false, error: "([^"]+)"/g,
  ];
  const tables = /const (?:\w*LABELS?|KIND|LABEL|ROLE_NAMES)\b[^=\n]*=\s*\{([\s\S]*?)\n\};/g;
  for (const file of files(SRC)) {
    const text = readFileSync(file, "utf8");
    if (!file.includes(`${path.sep}i18n${path.sep}`)) {
      for (const re of shownLater) for (const m of text.matchAll(re)) if (!found.has(unescape(m[1]))) found.set(unescape(m[1]), path.relative(SRC, file));
      for (const m of text.matchAll(tables))
        for (const v of m[1].matchAll(/:\s*"((?:[^"\\]|\\.)*)"/g)) if (!found.has(unescape(v[1]))) found.set(unescape(v[1]), path.relative(SRC, file));
      if (file.endsWith(`data${path.sep}datasets.ts`))
        for (const v of text.matchAll(/\b(?:title|description|label): "((?:[^"\\]|\\.)*)"/g)) found.set(unescape(v[1]), "lib/data/datasets.ts");
    }
    // t(cond ? "one" : "other")
    for (const m of text.matchAll(/\b(?:t|tr)\(\s*[^()"'`]*?\?\s*"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g))
      for (const v of [m[1], m[2]]) if (!found.has(unescape(v))) found.set(unescape(v), path.relative(SRC, file));
    for (const re of patterns) {
      for (const m of text.matchAll(re)) {
        const s = unescape(m[1]);
        if (!found.has(s)) found.set(s, path.relative(SRC, file));
      }
    }
  }
  return found;
}

/** English text that lives in data tables and gets translated where it's shown. */
function tableStrings(): string[] {
  return [
    ...ALLERGENS,
    ...Object.values(ITEM_CATEGORY_LABELS),
    ...Object.values(RECIPE_TYPE_LABELS),
    ...Object.values(RECIPE_TYPE_PLURAL),
    ...Object.values(ROLE_LABELS),
    ...Object.values(ROLE_DESCRIPTIONS),
    ...NAV_ITEMS.flatMap((n) => [n.label, n.description]),
    ...Object.values(HELP).flatMap((h) => [h.title, h.body]),
    ...Object.values(GUIDE_TIPS).flatMap((h) => [h.title, h.body]),
    ...Object.values(FEATURES).flatMap((f) => [f.label, f.description, f.where]),
    ...Object.values(MODES).flatMap((m) => [m.label, m.tagline, m.forWho]),
    ...Object.values(MILESTONES).map((m) => m.label),
    ...Object.values(DESIGN_INFO).flatMap((d) => [d.label, d.plural, d.blurb, d.printNote, ...d.views.map((v) => v.label)]),
    "Square", "Board",
    ...PATTERNS.map((p) => (p === "none" ? "None" : p[0].toUpperCase() + p.slice(1))),
    ...PALETTES.map((p) => p.name),
    ...FONT_PAIRS.map((p) => p.name),
    ...Object.values(FONT_LABELS),
    ...Object.values(LOGO_STYLE_LABELS),
    ...Object.values(COLOR_ROLE_LABELS).flatMap((c) => [c.label, c.hint]),
    ...Object.values(WEEKDAY_LABELS),
    ...Object.values(EQUIPMENT_KIND_LABELS),
    ...Object.values(COMPLIANCE_KIND_LABELS),
    ...Object.values(EXPIRY_LABEL),
    ...Object.values(STATUS_LABEL),
    ...TEMPLATE_GROUPS.map((g) => g.title),
    ...Object.keys(TEMPLATE_ITEMS),
    ...RECIPE_TEMPLATES.flatMap((r) => [
      r.name,
      r.blurb,
      r.category,
      ...(r.description ? [r.description] : []),
      ...(r.notes ? [r.notes] : []),
      ...(r.sizes ?? ["Standard"]),
      ...r.steps,
      ...r.lines.flatMap((l) => (l.note ? [l.note] : [])),
    ]),
    ...STARTER_CHECKLISTS.flatMap((c) => [c.name, c.description, ...c.items.map((i) => i.label)]),
    ...STARTER_PROCEDURES.flatMap((p) => [p.title, p.category, p.summary, ...p.steps.flatMap((st) => [st.text, ...(st.note ? [st.note] : [])])]),
    ...MASCOT_CHATTER,
    ...Object.values(MASCOT_COUNTED_LINES).flatMap((l) => [l.one, l.many]),
    ...Object.values(ATTENTION_TEXT).flatMap((a) => [a.one, a.many]),
    ...extraStrings,
  ];
}

describe("Simplified Chinese", () => {
  it("translates every string the app shows", () => {
    const missing: string[] = [];
    for (const [s, file] of translatableStrings()) if (!(s in zhCN)) missing.push(`${file}: ${s}`);
    for (const s of tableStrings()) if (!(s in zhCN)) missing.push(`(table): ${s}`);
    if (process.env.DUMP_MISSING) writeFileSync(process.env.DUMP_MISSING, JSON.stringify([...new Set(missing.map((m) => m.slice(m.indexOf(": ") + 2)))], null, 1));
    expect(missing, `${missing.length} untranslated strings`).toEqual([]);
  });

  it("keeps every {placeholder} in the translation", () => {
    const broken = Object.entries(zhCN).filter(([en, zh]) => {
      const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
      return names(en) !== names(zh);
    });
    expect(broken.map(([en]) => en)).toEqual([]);
  });

  it("has no leftover entries the app no longer uses", () => {
    const used = new Set([...translatableStrings().keys(), ...tableStrings()]);
    const unused = Object.keys(zhCN).filter((k) => !used.has(k));
    if (process.env.DUMP_UNUSED) writeFileSync(process.env.DUMP_UNUSED, JSON.stringify(unused));
    expect(unused).toEqual([]);
  });
});
