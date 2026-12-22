"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { withBase } from "@/lib/base-path";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const [message, setMessage] = useState(() =>
    isSupabaseConfigured ? "Завершаем вход…" : "Синхронизация не настроена в этой сборке.",
  );

  useEffect(() => {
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
          setMessage(`Не удалось войти: ${error.message}`);
          return;
        }
        if (data.session) redirectHome();
      })
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : "Не удалось завершить вход");
      });

    const timeout = window.setTimeout(() => {
      if (finished) return;
      const url = new URL(window.location.href);
      const hasError = url.searchParams.get("error_description") || url.searchParams.get("error");
      if (hasError) {
        setMessage(`Не удалось войти: ${hasError}`);
      } else {
        setMessage("Ссылка для входа не сработала или устарела. Вернитесь в настройки и запросите новую.");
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
      <h1 className="display text-2xl font-bold">Вход в upskills</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted" role="status">
        {message}
      </p>
      <div className="mt-5 flex gap-2">
        <Link href="/" className="btn btn-secondary btn-sm">
          На главную
        </Link>
        <Link href="/settings/" className="btn btn-ghost btn-sm">
          В настройки
        </Link>
      </div>
    </div>
  );
}
