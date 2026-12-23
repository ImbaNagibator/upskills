import { enDictionary } from "./i18n/dict";

export type Locale = "ru" | "en";
export const LOCALES: Locale[] = ["ru", "en"];
export const DEFAULT_LOCALE: Locale = "ru";
export const LOCALE_STORAGE_KEY = "upskills-locale";

export type TVariables = Record<string, string | number>;
export type TFunction = (key: string, vars?: TVariables) => string;

export function normalizeLocale(value: unknown): Locale {
  return value === "en" ? "en" : "ru";
}

export function isLocale(value: unknown): value is Locale {
  return value === "ru" || value === "en";
}

export function translate(locale: Locale, key: string, vars?: TVariables): string {
  let text = locale === "en" ? (enDictionary[key] ?? key) : key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function hasTranslation(locale: Locale, key: string): boolean {
  return locale !== "en" || Object.prototype.hasOwnProperty.call(enDictionary, key);
}

export type PluralForms = {
  ru: [string, string, string];
  en: [string, string];
};

/** Подбирает форму слова по числу с учётом русских и английских правил. */
export function pluralize(locale: Locale, count: number, forms: PluralForms): string {
  if (locale === "en") {
    return count === 1 ? forms.en[0] : forms.en[1];
  }
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms.ru[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms.ru[1];
  return forms.ru[2];
}

export function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-US" : "ru-RU";
}
