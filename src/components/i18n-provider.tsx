"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useRef,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { getDb, setSettingValue } from "@/lib/db";
import {
  normalizeLocale,
  translate,
  type Locale,
  type TFunction,
} from "@/lib/i18n";
import {
  getLocaleSnapshot,
  getServerLocaleSnapshot,
  subscribeLocale,
  writeStoredLocale,
} from "@/lib/locale-store";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TFunction;
  ready: boolean;
};

const I18nContext = createContext<I18nContextValue>({
  locale: "ru",
  setLocale: () => undefined,
  t: (key) => key,
  ready: false,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getServerLocaleSnapshot);
  const previousStored = useRef<unknown>(undefined);

  const stored = useLiveQuery(
    async () => {
      const row = await getDb().settings.get("locale");
      return row?.value ?? null;
    },
    [],
    undefined,
  );

  // Синхронизированная настройка из БД (в том числе пришедшая с другого устройства)
  // становится актуальным языком на этом устройстве.
  useEffect(() => {
    if (stored === undefined || stored === null) return;
    if (previousStored.current === stored) return;
    previousStored.current = stored;
    const next = normalizeLocale(stored);
    if (next !== getLocaleSnapshot()) writeStoredLocale(next);
  }, [stored]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((value: Locale) => {
    const normalized = normalizeLocale(value);
    writeStoredLocale(normalized);
    void setSettingValue("locale", normalized).catch(() => undefined);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      ready: true,
      t: (key, vars) => translate(locale, key, vars),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function useT(): TFunction {
  return useContext(I18nContext).t;
}
