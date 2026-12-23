"use client";

import { LOCALE_STORAGE_KEY, normalizeLocale, type Locale } from "./i18n";

const LOCALE_EVENT = "upskills:locale";

function subscribeLocale(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(LOCALE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(LOCALE_EVENT, listener);
  };
}

export function getStoredLocale(): Locale {
  if (typeof window === "undefined") return "ru";
  return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
}

function getServerLocale(): Locale {
  return "ru";
}

export function writeStoredLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  window.dispatchEvent(new Event(LOCALE_EVENT));
}

export { subscribeLocale, getStoredLocale as getLocaleSnapshot, getServerLocale as getServerLocaleSnapshot };
