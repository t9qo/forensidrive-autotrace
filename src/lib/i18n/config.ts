export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** The product is Arabic-first. */
export const DEFAULT_LOCALE: Locale = "ar";

export const LOCALE_DIRECTION: Record<Locale, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};

export const LOCALE_LABEL: Record<Locale, string> = {
  ar: "العربية",
  en: "English",
};

export function directionOf(locale: Locale): "rtl" | "ltr" {
  return LOCALE_DIRECTION[locale];
}
