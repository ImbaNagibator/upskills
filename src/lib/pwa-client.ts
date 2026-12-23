"use client";

import { translate } from "./i18n";
import { getStoredLocale } from "./locale-store";

const OFFLINE_PREFIX = "upskills:offline:";

function t(key: string): string {
  return translate(getStoredLocale(), key);
}

export function offlineSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    Boolean(navigator.serviceWorker.controller)
  );
}

export function getOfflineTracks(): Record<string, number> {
  if (typeof window === "undefined") return {};
  const result: Record<string, number> = {};
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key || !key.startsWith(OFFLINE_PREFIX)) continue;
    const value = Number(window.localStorage.getItem(key));
    if (value > 0) result[key.slice(OFFLINE_PREFIX.length)] = value;
  }
  return result;
}

export async function cacheTrackOffline(
  trackId: string,
): Promise<{ ok: boolean; cached?: number; error?: string }> {
  if (!offlineSupported()) {
    return {
      ok: false,
      error: t(
        "Офлайн-загрузка доступна в опубликованной версии или production-сборке после первого открытия.",
      ),
    };
  }
  const controller = navigator.serviceWorker.controller;
  if (!controller) {
    return { ok: false, error: t("Service worker ещё не активирован. Обновите страницу и попробуйте снова.") };
  }

  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => {
      resolve({ ok: false, error: t("Сервис-воркер не ответил вовремя. Попробуйте ещё раз.") });
    }, 60_000);
    channel.port1.onmessage = (event: MessageEvent<{ ok: boolean; cached?: number; error?: string }>) => {
      window.clearTimeout(timer);
      const data = event.data;
      if (data?.ok) {
        window.localStorage.setItem(`${OFFLINE_PREFIX}${trackId}`, String(data.cached ?? 0));
      }
      resolve(data ?? { ok: false, error: t("Пустой ответ от service worker") });
    };
    controller.postMessage({ type: "CACHE_TRACK", trackId }, [channel.port2]);
  });
}
