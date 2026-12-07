import { Fragment, createElement, type ReactNode } from "react";
import type { Locale } from "./config";
import { zhCN } from "./zh-CN";

/**
 * Translations are keyed by the English text, so English needs no dictionary
 * and anything not yet translated falls back to English.
 * Placeholders look like {name}.
 */
export type Vars = Record<string, string | number | null | undefined>;
export type T = (english: string, vars?: Vars) => string;

const DICTIONARIES: Record<Locale, Record<string, string> | null> = {
  en: null,
  "zh-CN": zhCN,
};

export function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k] ?? "") : m));
}

export function translator(locale: Locale): T {
  const dict = DICTIONARIES[locale];
  return (english, vars) => fill(dict?.[english] ?? english, vars);
}

/** Like t(), but placeholders can be elements, e.g. a bold name or a link. */
export function rich(text: string, parts: Record<string, ReactNode>): ReactNode {
  const pieces = text.split(/(\{\w+\})/g);
  return createElement(
    Fragment,
    null,
    ...pieces.map((p, i) => {
      const m = p.match(/^\{(\w+)\}$/);
      return createElement(Fragment, { key: i }, m && m[1] in parts ? parts[m[1]] : p);
    }),
  );
}

/** Locale tag for Intl formatting. */
export const intlLocale = (locale: Locale) => (locale === "zh-CN" ? "zh-CN" : "en-US");

export function formatDate(locale: Locale, value: number | Date, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Date(value).toLocaleDateString(intlLocale(locale), opts);
}

export function formatTime(locale: Locale, value: number | Date) {
  return new Date(value).toLocaleTimeString(intlLocale(locale), { hour: "numeric", minute: "2-digit" });
}

/** "2:19 PM" / "下午2:19" from a timestamp. */
export const formatClock = formatTime;
