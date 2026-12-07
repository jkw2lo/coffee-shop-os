export const LOCALES = ["en", "zh-CN"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "shopos_locale";

/** Each language's name, written in that language. */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  "zh-CN": "简体中文",
};

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** Best match from an Accept-Language header. */
export function localeFromHeader(header: string | null): Locale {
  return header && /(^|,)\s*zh/i.test(header) ? "zh-CN" : DEFAULT_LOCALE;
}
