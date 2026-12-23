"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CloudOff, RefreshCw, X } from "lucide-react";
import { withBase } from "@/lib/base-path";
import { useT } from "@/components/i18n-provider";

export function PwaManager() {
  const t = useT();
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    let cancelled = false;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(withBase("/sw.js"), {
          scope: withBase("/"),
        });
        if (cancelled) return;

        if (registration.waiting) {
          waitingRef.current = registration.waiting;
          setUpdateAvailable(true);
        }

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              waitingRef.current = installing;
              setUpdateAvailable(true);
            }
          });
        });

        navigator.serviceWorker.addEventListener("controllerchange", () => {
          // Перезагружаем страницу только после явного действия пользователя
          // «Обновить», а не при первой установке service worker.
          if (!reloadingRef.current) return;
          reloadingRef.current = false;
          window.location.reload();
        });
      } catch (error) {
        console.warn("Service worker registration failed", error);
      }
    };

    void register();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!updateAvailable || dismissed) return null;

  return (
    <div className="fixed inset-x-0 bottom-[74px] z-[70] flex justify-center px-4 lg:bottom-6">
      <div className="flex items-center gap-3 rounded-2xl border border-line-strong bg-ink px-4 py-3 text-sm text-ink-fg shadow-2xl">
        <RefreshCw size={16} className="shrink-0 text-accent" />
        <span className="font-medium">{t("Доступна новая версия upskills")}</span>
        <button
          type="button"
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-accent-fg transition-opacity hover:opacity-90"
          onClick={() => {
            reloadingRef.current = true;
            waitingRef.current?.postMessage({ type: "SKIP_WAITING" });
          }}
        >
          {t("Обновить")}
        </button>
        <button
          type="button"
          aria-label={t("Скрыть уведомление")}
          className="rounded-lg p-1 text-ink-muted transition-colors hover:text-ink-fg"
          onClick={() => setDismissed(true)}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

export function OfflinePageContent() {
  const t = useT();
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-faint">
        <CloudOff size={24} />
      </span>
      <p className="kicker mb-2">{t("Офлайн")}</p>
      <h1 className="display text-3xl font-bold">{t("Нет подключения к сети")}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {t(
          "Эта страница ещё не сохранена на устройстве. Уже открытые вопросы, изученные карточки и скачанные треки доступны без интернета. Когда сеть появится, всё синхронизируется автоматически.",
        )}
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        {t("На главную")}
      </Link>
    </div>
  );
}
