import type { Locale } from "./i18n/config";
import type { Money } from "@/domain";

/**
 * Formatting helpers.
 *
 * Investigation data favours precision, so numeric output uses Latin digits
 * even in the Arabic locale (`-u-nu-latn`). Prose/labels stay in Arabic script.
 * Dates render in the operator's timezone; timestamps on the wire are UTC.
 */

const NUMBER_LOCALE: Record<Locale, string> = {
  ar: "ar-SA-u-nu-latn",
  en: "en-US",
};

const DATE_LOCALE: Record<Locale, string> = {
  ar: "ar-SA-u-nu-latn-ca-gregory",
  en: "en-GB",
};

export function formatNumber(
  value: number,
  locale: Locale = "ar",
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], options).format(value);
}

export function formatCompactNumber(value: number, locale: Locale = "ar"): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatMoney(money: Money, locale: Locale = "ar"): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: money.currency,
    maximumFractionDigits: 0,
  }).format(money.value);
}

export function formatPercent(
  ratio: number,
  locale: Locale = "ar",
  fractionDigits = 0,
): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "percent",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(ratio);
}

export function formatDate(
  iso: string,
  locale: Locale = "ar",
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], options).format(new Date(iso));
}

export function formatDateTime(iso: string, locale: Locale = "ar"): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** Precise UTC stamp for audit trails / evidence — never localised digits. */
export function formatUtcStamp(iso: string): string {
  return new Date(iso).toISOString().replace("T", " ").replace(".000Z", "Z");
}

const RELATIVE_DIVISIONS: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { amount: 60, unit: "seconds" },
  { amount: 60, unit: "minutes" },
  { amount: 24, unit: "hours" },
  { amount: 7, unit: "days" },
  { amount: 4.34524, unit: "weeks" },
  { amount: 12, unit: "months" },
  { amount: Number.POSITIVE_INFINITY, unit: "years" },
];

export function formatRelativeTime(iso: string, locale: Locale = "ar"): string {
  const rtf = new Intl.RelativeTimeFormat(NUMBER_LOCALE[locale], { numeric: "auto" });
  let duration = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const division of RELATIVE_DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return rtf.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }
  return rtf.format(Math.round(duration), "years");
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"];

export function formatBytes(bytes: number, locale: Locale = "ar"): string {
  if (bytes === 0) return "0 B";
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${formatNumber(value, locale, { maximumFractionDigits: exponent === 0 ? 0 : 1 })} ${BYTE_UNITS[exponent]}`;
}

/** Break a long hash/hex string into readable 4-char groups (visual only). */
export function groupHash(hash: string, groupSize = 4): string {
  return hash.replace(new RegExp(`(.{${groupSize}})`, "g"), "$1 ").trim();
}

export function signed(value: number, locale: Locale = "ar"): string {
  const formatted = formatNumber(Math.abs(value), locale);
  return value >= 0 ? `+${formatted}` : `−${formatted}`;
}
