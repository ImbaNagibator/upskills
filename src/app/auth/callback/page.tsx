"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { withBase } from "@/lib/base-path";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useI18n } from "@/components/i18n-provider";

export default function AuthCallbackPage() {
  const { t } = useI18n();
  const tRef = useRef(t);
  const [message, setMessage] = useState(() =>
    isSupabaseConfigured
      ? t("Завершаем вход…")
      : t("Синхронизация не настроена в этой сборке."),
  );

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    const translate = (key: string, vars?: Record<string, string | number>) =>
      tRef.current(key, vars);
    if (!isSupabaseConfigured) return;
    const supabase = getSupabase();
    if (!supabase) return;

    let finished = false;
    const redirectHome = () => {
      if (finished) return;
      finished = true;
      window.location.replace(withBase("/"));
    };

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) window.setTimeout(redirectHome, 250);
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          setMessage(translate("Не удалось войти: {error}", { error: error.message }));
          return;
        }
        if (data.session) redirectHome();
      })
      .catch((error: unknown) => {
        setMessage(
          error instanceof Error ? error.message : translate("Не удалось завершить вход"),
        );
      });

    const timeout = window.setTimeout(() => {
      if (finished) return;
      const url = new URL(window.location.href);
      const hasError = url.searchParams.get("error_description") || url.searchParams.get("error");
      if (hasError) {
        setMessage(translate("Не удалось войти: {error}", { error: hasError }));
      } else {
        setMessage(
          translate(
            "Ссылка для входа не сработала или устарела. Вернитесь в настройки и запросите новую.",
          ),
        );
      }
    }, 9000);

    return () => {
      window.clearTimeout(timeout);
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center text-center">
      <Loader2 size={24} className="mb-4 animate-spin text-accent" />
      <h1 className="display text-2xl font-bold">{t("Вход в upskills")}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted" role="status">
        {message}
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/" className="btn btn-secondary btn-sm">
          {t("На главную")}
        </Link>
        <Link href="/settings/" className="btn btn-ghost btn-sm">
          {t("В настройки")}
        </Link>
      </div>
    </div>
  );
}
