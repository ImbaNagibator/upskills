"use client";

import { useSyncExternalStore } from "react";

const INTERVAL_MS = 30_000;

let currentNow = 0;
let timer: number | null = null;
const listeners = new Set<() => void>();

function tick() {
  currentNow = Date.now();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (timer === null) {
    tick();
    timer = window.setInterval(tick, INTERVAL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
      currentNow = 0;
    }
  };
}

function getSnapshot(): number {
  return currentNow;
}

function getServerSnapshot(): number {
  return 0;
}

/**
 * Текущее время с обновлением раз в 30 секунд.
 * До подписки (SSR и первый рендер) возвращает 0 — это делает гидратацию детерминированной.
 */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
