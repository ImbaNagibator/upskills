"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "upskills-theme";

let currentTheme: Theme | null = null;
const listeners = new Set<() => void>();

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(theme);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}

export function setStoredTheme(theme: Theme): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
  currentTheme = theme;
  listeners.forEach((listener) => listener());
}

function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      const stored = getStoredTheme();
      currentTheme = stored;
      if (stored === "system") applyTheme("system");
      listener();
    };
    media.addEventListener("change", onSystemChange);
    return () => {
      listeners.delete(listener);
      media.removeEventListener("change", onSystemChange);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

function getThemeSnapshot(): Theme {
  if (currentTheme === null) {
    currentTheme = getStoredTheme();
    // Синхронизируем класс темы, если он ещё не был применён.
    applyTheme(currentTheme);
  }
  return currentTheme;
}

function getServerThemeSnapshot(): Theme {
  return "system";
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  return { theme, setTheme: setStoredTheme, ready: true };
}
