"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  CheckCircle2,
  CircleAlert,
  Cloud,
  CloudOff,
  Download,
  GitBranch,
  HardDriveDownload,
  Loader2,
  LogOut,
  Mail,
  Minus,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Target,
  Upload,
} from "lucide-react";
import { PageHeader, formatDateTime } from "@/components/bits";
import { AccountAvatar } from "@/components/account-badge";
import { GradeFilter } from "@/components/grade-filter";
import { useI18n, useT } from "@/components/i18n-provider";
import { ThemeSegmented } from "@/components/theme-toggle";
import { LanguageSegmented } from "@/components/language-toggle";
import { useSync, type SyncStatus } from "@/components/sync-provider";
import { ALL_GRADES, normalizeGrades, type Grade } from "@/lib/grades";
import {
  DEFAULT_SETTINGS,
  clearLocalData,
  exportBackup,
  getDb,
  importBackup,
  setSettingValue,
  type BackupPayload,
} from "@/lib/db";
import { pluralize } from "@/lib/i18n";
import {
  cacheTrackOffline,
  getOfflineTracks,
  offlineSupported,
} from "@/lib/pwa-client";
import type { Track } from "@/lib/tracks";

type SettingsPanelProps = {
  tracks: Track[];
  trackCounts: Record<string, number>;
};

type StatusMessage = { tone: "ok" | "error"; text: string } | null;

const SYNC_LABELS: Record<SyncStatus, string> = {
  disabled: "Не настроена",
  "signed-out": "Вход не выполнен",
  idle: "Готово к синхронизации",
  syncing: "Синхронизация…",
  synced: "Синхронизировано",
  error: "Ошибка синхронизации",
};

export function SettingsPanel({ tracks, trackCounts }: SettingsPanelProps) {
  const { locale, t } = useI18n();
  const goals = useLiveQuery(
    async () => {
      const rows = await getDb().settings.toArray();
      const read = (key: string, fallback: number) => {
        const value = rows.find((row) => row.key === key)?.value;
        return typeof value === "number" ? value : fallback;
      };
      const rawGrades = rows.find((row) => row.key === "studyGrades")?.value;
      const parsedGrades = Array.isArray(rawGrades) ? normalizeGrades(rawGrades) : [];
      const studyGrades: Grade[] = parsedGrades.length > 0 ? parsedGrades : [...ALL_GRADES];
      return {
        dailyGoal: read("dailyGoal", DEFAULT_SETTINGS.dailyGoal),
        newGoal: read("newGoal", DEFAULT_SETTINGS.newGoal),
        studyGrades,
      };
    },
    [],
    { dailyGoal: DEFAULT_SETTINGS.dailyGoal, newGoal: DEFAULT_SETTINGS.newGoal, studyGrades: [...ALL_GRADES] as Grade[] },
  );

  const [dataMessage, setDataMessage] = useState<StatusMessage>(null);
  const [offlineMessage, setOfflineMessage] = useState<StatusMessage>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [downloads, setDownloads] = useState<Record<string, number>>({});
  const [cachingTrack, setCachingTrack] = useState<string | null>(null);
  const [busyData, setBusyData] = useState(false);

  useEffect(() => {
    const updateReady = () => setOfflineReady(offlineSupported());
    const init = window.setTimeout(() => {
      setDownloads(getOfflineTracks());
      updateReady();
    }, 0);
    navigator.serviceWorker?.addEventListener("controllerchange", updateReady);
    return () => {
      window.clearTimeout(init);
      navigator.serviceWorker?.removeEventListener("controllerchange", updateReady);
    };
  }, []);

  const changeGoal = async (key: "dailyGoal" | "newGoal", delta: number) => {
    const current = goals[key];
    const min = key === "dailyGoal" ? 5 : 1;
    const max = key === "dailyGoal" ? 60 : 20;
    const step = key === "dailyGoal" ? 5 : 1;
    const next = Math.min(max, Math.max(min, current + delta * step));
    if (next === current) return;
    await setSettingValue(key, next);
  };

  const handleExport = async () => {
    setBusyData(true);
    setDataMessage(null);
    try {
      const payload = await exportBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `upskills-backup-${date}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setDataMessage({ tone: "ok", text: t("Резервная копия сохранена в файл.") });
    } catch (error) {
      setDataMessage({
        tone: "error",
        text: error instanceof Error ? error.message : t("Не удалось экспортировать данные"),
      });
    } finally {
      setBusyData(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    setDataMessage(null);
    try {
      const payload = JSON.parse(await file.text()) as BackupPayload;
      const result = await importBackup(payload);
      setDataMessage({
        tone: "ok",
        text: t("Импорт завершён. В хранилище {count} {records}; более свежие локальные данные сохранены.", {
          count: result.imported,
          records: pluralize(locale, result.imported, {
            ru: ["запись", "записи", "записей"],
            en: ["record", "records"],
          }),
        }),
      });
    } catch (error) {
      setDataMessage({
        tone: "error",
        text: error instanceof Error ? error.message : t("Не удалось импортировать файл"),
      });
    } finally {
      setImporting(false);
    }
  };

  const handleReset = async () => {
    if (
      !window.confirm(
        t("Сбросить весь локальный прогресс, заметки и черновики на этом устройстве? Действие необратимо."),
      )
    ) {
      return;
    }
    setBusyData(true);
    try {
      await clearLocalData();
      window.location.reload();
    } catch (error) {
      setBusyData(false);
      setDataMessage({
        tone: "error",
        text: error instanceof Error ? error.message : t("Не удалось сбросить данные"),
      });
    }
  };

  const handleCacheTrack = async (trackId: string) => {
    setCachingTrack(trackId);
    setOfflineMessage(null);
    try {
      const result = await cacheTrackOffline(trackId);
      if (result.ok) {
        const cachedCount = result.cached ?? trackCounts[trackId] ?? 0;
        setDownloads(getOfflineTracks());
        setOfflineMessage({
          tone: "ok",
          text: t("Трек сохранён для офлайна: {count} {pages}.", {
            count: cachedCount,
            pages: pluralize(locale, cachedCount, {
              ru: ["страница", "страницы", "страниц"],
              en: ["page", "pages"],
            }),
          }),
        });
      } else {
        setOfflineMessage({ tone: "error", text: result.error ?? t("Не удалось скачать трек") });
      }
    } finally {
      setCachingTrack(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        kicker={t("Конфигурация")}
        title={t("Настройки")}
        description={t(
          "Учебный ритм, оформление, синхронизация между телефоном и ноутбуком, резервные копии и офлайн-доступ.",
        )}
      />

      <div className="grid grid-cols-1 gap-4">
        {/* Goals + theme */}
        <section className="grid gap-4 md:grid-cols-2">
          <div id="study" className="card-flat min-w-0 scroll-mt-24 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Target size={17} />
              </span>
              <div>
                <p className="kicker">{t("Учёба")}</p>
                <h2 className="display text-xl font-bold">{t("Цель и грейды")}</h2>
              </div>
            </div>

            <div className="space-y-4">
              <GoalRow
                label={t("Повторений в день")}
                hint={t("Сколько карточек из очереди брать за сессию")}
                value={goals.dailyGoal}
                onMinus={() => void changeGoal("dailyGoal", -1)}
                onPlus={() => void changeGoal("dailyGoal", 1)}
                canMinus={goals.dailyGoal > 5}
                canPlus={goals.dailyGoal < 60}
              />
              <GoalRow
                label={t("Новых вопросов в день")}
                hint={t("Чтобы не перегружаться новыми темами")}
                value={goals.newGoal}
                onMinus={() => void changeGoal("newGoal", -1)}
                onPlus={() => void changeGoal("newGoal", 1)}
                canMinus={goals.newGoal > 1}
                canPlus={goals.newGoal < 20}
              />
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-sm font-semibold">{t("Какие грейды учить")}</p>
              <p className="mb-3 mt-0.5 text-[11px] leading-relaxed text-muted">
                {t(
                  "Влияет на дневной план и подбор вопросов на главной. Например, «Начинаю с нуля» оставит только Junior, «Джуниор → мидл» — Junior и Middle. Любую комбинацию можно собрать вручную.",
                )}
              </p>
              <GradeFilter
                value={goals.studyGrades}
                onChange={(next) => void setSettingValue("studyGrades", next)}
                showPresets
              />
            </div>

            <p className="mt-4 text-xs leading-relaxed text-faint">
              {t("Цель — ориентир, а не дедлайн. Лучше 15 минут каждый день, чем три часа раз в неделю.")}
            </p>
          </div>

          <div className="card-flat min-w-0 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-fg">
                <Palette size={17} />
              </span>
              <div>
                <p className="kicker">{t("Интерфейс")}</p>
                <h2 className="display text-xl font-bold">{t("Оформление")}</h2>
              </div>
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">{t("Язык интерфейса")}</p>
            <LanguageSegmented />
            <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-faint">{t("Тема оформления")}</p>
            <ThemeSegmented />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              {t(
                "«Система» следует настройке телефона или ноутбука и автоматически переключает светлую и тёмную темы. Выбор хранится локально на устройстве.",
              )}
            </p>
            <div className="mt-5 rounded-xl border border-line bg-surface-2/50 px-4 py-3 text-xs leading-relaxed text-muted">
              {t(
                "upskills — PWA: приложение можно добавить на домашний экран телефона. В Safari: «Поделиться → На экран Домой», в Chrome: меню → «Установить приложение».",
              )}
            </div>
          </div>
        </section>

        {/* Sync */}
        <SyncSection />

        {/* Data */}
        <section className="card-flat p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-fg">
              <Download size={17} />
            </span>
            <div>
              <p className="kicker">{t("Данные")}</p>
              <h2 className="display text-xl font-bold">{t("Резервные копии и сброс")}</h2>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            {t(
              "Прогресс, заметки, черновики кода, английский и диагностика хранятся в браузере. Экспорт в JSON пригодится для переноса без облака или дополнительной страховки.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" disabled={busyData} onClick={() => void handleExport()}>
              {busyData ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {t("Экспортировать JSON")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {t("Импортировать JSON")}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleImport(event)}
            />
            <button
              type="button"
              className="btn btn-danger btn-sm sm:ml-auto"
              disabled={busyData}
              onClick={() => void handleReset()}
            >
              <RotateCcw size={14} /> {t("Сбросить локальные данные")}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-faint">
            {t(
              "Импорт мягкий: для каждой записи побеждает более свежая версия. Сброс очищает только это устройство — если включена синхронизация, облачные данные вернутся при следующем входе.",
            )}
          </p>
          {dataMessage && (
            <InlineMessage tone={dataMessage.tone} text={dataMessage.text} />
          )}
        </section>

        {/* Offline */}
        <section className="card-flat p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-fg">
              <HardDriveDownload size={17} />
            </span>
            <div>
              <p className="kicker">{t("Офлайн")}</p>
              <h2 className="display text-xl font-bold">{t("Скачать треки на устройство")}</h2>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            {t(
              "Страницы трека кешируются в service worker и открываются без сети. Приложение и так работает офлайн после первого визита; загрузка трека полезна перед поездкой или в метро.",
            )}
          </p>
          {!offlineReady && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warn/25 bg-warn-soft/60 px-4 py-3 text-xs leading-relaxed text-muted">
              <CircleAlert size={15} className="mt-0.5 shrink-0 text-warn" />
              <span>
                {t(
                  "Сейчас service worker не активен (dev-режим или первый визит). Загрузка треков станет доступна в опубликованной версии после первого открытия.",
                )}
              </span>
            </div>
          )}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {tracks.map((track) => {
              const saved = downloads[track.id];
              const isCaching = cachingTrack === track.id;
              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold"
                      style={{
                        color: track.color,
                        backgroundColor: `color-mix(in srgb, ${track.color} 13%, transparent)`,
                      }}
                    >
                      {track.short}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t(track.navTitle)}</p>
                      <p className="text-[11px] text-muted">
                        {saved
                          ? t("Скачано · {count} {pages}", {
                              count: saved,
                              pages: pluralize(locale, saved, {
                                ru: ["страница", "страницы", "страниц"],
                                en: ["page", "pages"],
                              }),
                            })
                          : t("{count} вопросов", { count: trackCounts[track.id] ?? track.count })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={clsx("btn btn-sm shrink-0", saved ? "btn-ghost" : "btn-secondary")}
                    disabled={!offlineReady || isCaching || cachingTrack !== null}
                    onClick={() => void handleCacheTrack(track.id)}
                  >
                    {isCaching ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : saved ? (
                      <CheckCircle2 size={14} className="text-good" />
                    ) : (
                      <Download size={14} />
                    )}
                    {saved ? t("Обновить") : t("Скачать")}
                  </button>
                </div>
              );
            })}
          </div>
          {offlineMessage && <InlineMessage tone={offlineMessage.tone} text={offlineMessage.text} />}
        </section>
      </div>
    </div>
  );
}

function GoalRow({
  label,
  hint,
  value,
  onMinus,
  onPlus,
  canMinus,
  canPlus,
}: {
  label: string;
  hint: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  canMinus: boolean;
  canPlus: boolean;
}) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-[11px] text-muted">{hint}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onMinus}
          disabled={!canMinus}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:text-fg disabled:opacity-40"
          aria-label={t("Уменьшить: {label}", { label })}
        >
          <Minus size={14} />
        </button>
        <span className="w-9 text-center font-mono text-sm font-bold">{value}</span>
        <button
          type="button"
          onClick={onPlus}
          disabled={!canPlus}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:text-fg disabled:opacity-40"
          aria-label={t("Увеличить: {label}", { label })}
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

function InlineMessage({ tone, text }: { tone: "ok" | "error"; text: string }) {
  return (
    <div
      className={clsx(
        "mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        tone === "ok" ? "border-good/25 bg-good-soft/60 text-fg" : "border-bad/25 bg-bad-soft/60 text-fg",
      )}
      role="status"
    >
      {tone === "ok" ? (
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-good" />
      ) : (
        <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" />
      )}
      <span>{text}</span>
    </div>
  );
}

function SyncSection() {
  const { locale, t } = useI18n();
  const {
    configured,
    user,
    status,
    error,
    lastSyncedAt,
    syncNow,
    signInWithGitHub,
    signInWithEmail,
    signOutAndClear,
  } = useSync();
  const [email, setEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState<StatusMessage>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const handleGitHub = async () => {
    setLocalError(null);
    setSigningIn(true);
    try {
      await signInWithGitHub();
    } catch (caught) {
      setSigningIn(false);
      setLocalError(caught instanceof Error ? caught.message : t("Не удалось начать вход через GitHub"));
    }
  };

  const handleEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSendingEmail(true);
    setEmailMessage(null);
    const result = await signInWithEmail(email);
    setSendingEmail(false);
    setEmailMessage({ tone: result.ok ? "ok" : "error", text: result.message });
    if (result.ok) setEmail("");
  };

  return (
    <section id="sync" className="card-flat min-w-0 scroll-mt-24 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-fg">
          {configured ? <Cloud size={17} /> : <CloudOff size={17} />}
        </span>
        <div className="flex-1">
          <p className="kicker">{t("Устройства")}</p>
          <h2 className="display text-xl font-bold">{t("Синхронизация")}</h2>
        </div>
        <span
          className={clsx(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            status === "error"
              ? "bg-bad-soft text-bad"
              : status === "synced"
                ? "bg-good-soft text-good"
                : status === "syncing"
                  ? "bg-info-soft text-info"
                  : "bg-surface-2 text-muted",
          )}
        >
          <span
            className={clsx(
              "h-1.5 w-1.5 rounded-full",
              status === "error"
                ? "bg-bad"
                : status === "synced"
                  ? "bg-good"
                  : status === "syncing"
                    ? "animate-pulse-soft bg-info"
                    : "bg-faint",
            )}
          />
          {t(SYNC_LABELS[status])}
        </span>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-line bg-surface-2/50 px-4 py-4 text-sm leading-relaxed text-muted">
          {t(
            "В этой сборке облачная синхронизация не подключена — всё работает локально на устройстве, а перенести прогресс можно через экспорт и импорт JSON. Чтобы включить Supabase, задайте",
          )}{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          {t("и")}{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          {t("при сборке и примените миграцию из")}{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">supabase/migrations</code>.
        </div>
      ) : user ? (
        <div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5">
            <div className="flex w-full min-w-0 flex-1 items-center gap-3 sm:w-auto">
              <AccountAvatar identity={user} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {t("Вы вошли как {name}", { name: t(user.displayName) })}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {t(user.providerLabel)}
                  {user.email && user.email !== user.displayName ? ` · ${user.email}` : ""}
                  {" · "}
                  {lastSyncedAt
                    ? t("Последняя синхронизация: {date}", {
                        date: formatDateTime(lastSyncedAt, locale),
                      })
                    : t("Последняя синхронизация: ещё не было")}
                </p>
              </div>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={status === "syncing"}
                onClick={() => void syncNow()}
              >
                <RefreshCw size={14} className={status === "syncing" ? "animate-spin" : ""} />
                {status === "syncing" ? t("Синхронизируем…") : t("Синхронизировать")}
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        "Выйти из аккаунта и очистить данные на этом устройстве? Облачный прогресс сохранится — при следующем входе он вернётся.",
                      ),
                    )
                  ) {
                    void signOutAndClear();
                  }
                }}
              >
                <LogOut size={14} /> {t("Выйти")}
              </button>
            </div>
          </div>
          {(error || localError) && <InlineMessage tone="error" text={(error ?? localError) as string} />}
          <p className="mt-3 text-xs leading-relaxed text-faint">
            {t(
              "Слияние идёт по последнему изменению каждого элемента. Прогресс, заметки, черновики, English, mock-сессии и диагностика синхронизируются автоматически после изменений, при возврате во вкладку и раз в две минуты.",
            )}
          </p>
        </div>
      ) : (
        <div>
          <p className="text-sm leading-relaxed text-muted">
            {t(
              "Войдите, чтобы прогресс с телефона и ноутбука был общим. Гостевой прогресс на этом устройстве сохранится и сольётся с облачным после входа.",
            )}
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <button
                type="button"
                className="btn btn-ink w-full"
                disabled={signingIn}
                onClick={() => void handleGitHub()}
              >
                {signingIn ? <Loader2 size={16} className="animate-spin" /> : <GitBranch size={16} />}
                {t("Войти через GitHub")}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                {t("Потребуется подтвердить доступ на GitHub. Пароль от GitHub приложению не передаётся.")}
              </p>
            </div>
            <form onSubmit={(event) => void handleEmail(event)}>
              <label htmlFor="sync-email" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Mail size={13} /> {t("Или войти по email")}
              </label>
              <div className="flex gap-2">
                <input
                  id="sync-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="input !h-10 min-w-0 flex-1 !text-sm"
                />
                <button type="submit" className="btn btn-secondary btn-sm !h-10 shrink-0 !px-4" disabled={sendingEmail}>
                  {sendingEmail ? <Loader2 size={14} className="animate-spin" /> : t("Получить ссылку")}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                {t("Пришлём одноразовую ссылку для входа. В Supabase должен быть включён Email-провайдер.")}
              </p>
            </form>
          </div>
          {emailMessage && <InlineMessage tone={emailMessage.tone} text={emailMessage.text} />}
          {(error || localError) && <InlineMessage tone="error" text={(error ?? localError) as string} />}
        </div>
      )}
    </section>
  );
}
