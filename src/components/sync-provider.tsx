"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { withBase } from "@/lib/base-path";
import { clearLocalData } from "@/lib/db";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { syncAll } from "@/lib/sync";

export type SyncStatus = "disabled" | "signed-out" | "idle" | "syncing" | "synced" | "error";

type SyncContextValue = {
  configured: boolean;
  user: Pick<User, "id" | "email"> | null;
  status: SyncStatus;
  error: string | null;
  lastSyncedAt: number | null;
  syncNow: () => Promise<void>;
  signInWithGitHub: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<{ ok: boolean; message: string }>;
  signOutAndClear: () => Promise<void>;
};

const SyncContext = createContext<SyncContextValue | null>(null);
const LAST_SYNCED_KEY = "upskills:last-synced";

export function SyncProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Pick<User, "id" | "email"> | null>(null);
  const [status, setStatus] = useState<SyncStatus>(isSupabaseConfigured ? "signed-out" : "disabled");
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const userIdRef = useRef<string | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    userIdRef.current = user?.id ?? null;
  }, [user]);

  useEffect(() => {
    const storedInit = window.setTimeout(() => {
      const stored = window.localStorage.getItem(LAST_SYNCED_KEY);
      if (stored) setLastSyncedAt(Number(stored) || null);
    }, 0);
    if (!isSupabaseConfigured) return () => window.clearTimeout(storedInit);
    const supabase = getSupabase();
    if (!supabase) return () => window.clearTimeout(storedInit);

    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser ? { id: sessionUser.id, email: sessionUser.email } : null);
      setStatus(sessionUser ? "idle" : "signed-out");
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser ? { id: sessionUser.id, email: sessionUser.email } : null);
      setStatus((previous) => {
        if (sessionUser) return previous === "syncing" ? previous : "idle";
        return "signed-out";
      });
      setError(null);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(storedInit);
      subscription.subscription.unsubscribe();
    };
  }, []);

  const syncNow = useCallback(async () => {
    const userId = userIdRef.current;
    if (!isSupabaseConfigured || !userId) return;
    if (inFlightRef.current) return inFlightRef.current;

    const task = (async () => {
      setStatus("syncing");
      setError(null);
      try {
        await syncAll(userId);
        const now = Date.now();
        setLastSyncedAt(now);
        window.localStorage.setItem(LAST_SYNCED_KEY, String(now));
        setStatus("synced");
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Не удалось синхронизировать данные";
        setError(message);
        setStatus("error");
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = task;
    return task;
  }, []);

  // Первичная синхронизация после входа и периодические попытки.
  useEffect(() => {
    if (!user) return;
    void syncNow();
    const interval = window.setInterval(() => void syncNow(), 120_000);
    return () => window.clearInterval(interval);
  }, [user, syncNow]);

  // Локальные изменения, возврат во вкладку, восстановление сети.
  useEffect(() => {
    if (!user) return;
    let debounce: number | undefined;

    const schedule = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => void syncNow(), 1800);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") schedule();
    };

    window.addEventListener("upskills:changed", schedule);
    window.addEventListener("online", schedule);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(debounce);
      window.removeEventListener("upskills:changed", schedule);
      window.removeEventListener("online", schedule);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, syncNow]);

  const signInWithGitHub = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) throw new Error("Supabase не настроен");
    setError(null);
    const redirectTo = `${window.location.origin}${withBase("/auth/callback/")}`;
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo,
        scopes: "read:user user:email",
      },
    });
    if (authError) {
      setError(authError.message);
      throw authError;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    const supabase = getSupabase();
    if (!supabase) return { ok: false, message: "Supabase не настроен" };
    setError(null);
    const redirectTo = `${window.location.origin}${withBase("/auth/callback/")}`;
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
    });
    if (authError) {
      setError(authError.message);
      return { ok: false, message: authError.message };
    }
    return {
      ok: true,
      message: "Отправили ссылку для входа. Проверьте почту и откройте её на этом устройстве.",
    };
  }, []);

  const signOutAndClear = useCallback(async () => {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    await clearLocalData();
    window.location.href = withBase("/");
  }, []);

  const value = useMemo<SyncContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      user,
      status,
      error,
      lastSyncedAt,
      syncNow,
      signInWithGitHub,
      signInWithEmail,
      signOutAndClear,
    }),
    [
      user,
      status,
      error,
      lastSyncedAt,
      syncNow,
      signInWithGitHub,
      signInWithEmail,
      signOutAndClear,
    ],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const context = useContext(SyncContext);
  if (!context) throw new Error("useSync must be used inside SyncProvider");
  return context;
}
