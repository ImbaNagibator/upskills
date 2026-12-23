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
import { PageHeader, formatDateTimeRu, pluralRu } from "@/components/bits";
import { AccountAvatar } from "@/components/account-badge";
import { GradeFilter } from "@/components/grade-filter";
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
      setDataMessage({ tone: "ok", text: "Резервная копия сохранена в файл." });
    } catch (error) {
      setDataMessage({
        tone: "error",
        text: error instanceof Error ? error.message : "Не удалось экспортировать данные",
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
        text: `Импорт завершён. В хранилище ${result.imported} ${pluralRu(result.imported, ["запись", "записи", "записей"])}; более свежие локальные данные сохранены.`,
      });
    } catch (error) {
      setDataMessage({
        tone: "error",
        text: error instanceof Error ? error.message : "Не удалось импортировать файл",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Сбросить весь локальный прогресс, заметки и черновики на этом устройстве? Действие необратимо.")) {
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
        text: error instanceof Error ? error.message : "Не удалось сбросить данные",
      });
    }
  };

  const handleCacheTrack = async (trackId: string) => {
    setCachingTrack(trackId);
    setOfflineMessage(null);
    try {
      const result = await cacheTrackOffline(trackId);
      if (result.ok) {
        setDownloads(getOfflineTracks());
        setOfflineMessage({
          tone: "ok",
          text: `Трек сохранён для офлайна: ${result.cached ?? trackCounts[trackId] ?? 0} ${pluralRu(result.cached ?? 0, ["страница", "страницы", "страниц"])}.`,
        });
      } else {
        setOfflineMessage({ tone: "error", text: result.error ?? "Не удалось скачать трек" });
      }
    } finally {
      setCachingTrack(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        kicker="Конфигурация"
        title="Настройки"
        description="Учебный ритм, оформление, синхронизация между телефоном и ноутбуком, резервные копии и офлайн-доступ."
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
                <p className="kicker">Учёба</p>
                <h2 className="display text-xl font-bold">Цель и грейды</h2>
              </div>
            </div>

            <div className="space-y-4">
              <GoalRow
                label="Повторений в день"
                hint="Сколько карточек из очереди брать за сессию"
                value={goals.dailyGoal}
                onMinus={() => void changeGoal("dailyGoal", -1)}
                onPlus={() => void changeGoal("dailyGoal", 1)}
                canMinus={goals.dailyGoal > 5}
                canPlus={goals.dailyGoal < 60}
              />
              <GoalRow
                label="Новых вопросов в день"
                hint="Чтобы не перегружаться новыми темами"
                value={goals.newGoal}
                onMinus={() => void changeGoal("newGoal", -1)}
                onPlus={() => void changeGoal("newGoal", 1)}
                canMinus={goals.newGoal > 1}
                canPlus={goals.newGoal < 20}
              />
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-sm font-semibold">Какие грейды учить</p>
              <p className="mb-3 mt-0.5 text-[11px] leading-relaxed text-muted">
                Влияет на дневной план и подбор вопросов на главной. Например, «Начинаю с нуля» оставит только
                Junior, «Джуниор → мидл» — Junior и Middle. Любую комбинацию можно собрать вручную.
              </p>
              <GradeFilter
                value={goals.studyGrades}
                onChange={(next) => void setSettingValue("studyGrades", next)}
                showPresets
              />
            </div>

            <p className="mt-4 text-xs leading-relaxed text-faint">
              Цель — ориентир, а не дедлайн. Лучше 15 минут каждый день, чем три часа раз в неделю.
            </p>
          </div>

          <div className="card-flat min-w-0 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-fg">
                <Palette size={17} />
              </span>
              <div>
                <p className="kicker">Интерфейс</p>
                <h2 className="display text-xl font-bold">Оформление</h2>
              </div>
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">Язык интерфейса</p>
            <LanguageSegmented />
            <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-faint">Тема оформления</p>
            <ThemeSegmented />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              «Система» следует настройке телефона или ноутбука и автоматически переключает светлую и тёмную темы.
              Выбор хранится локально на устройстве.
            </p>
            <div className="mt-5 rounded-xl border border-line bg-surface-2/50 px-4 py-3 text-xs leading-relaxed text-muted">
              upskills — PWA: приложение можно добавить на домашний экран телефона. В Safari: «Поделиться → На экран
              Домой», в Chrome: меню → «Установить приложение».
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
              <p className="kicker">Данные</p>
              <h2 className="display text-xl font-bold">Резервные копии и сброс</h2>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Прогресс, заметки, черновики кода, английский и диагностика хранятся в браузере. Экспорт в JSON пригодится
            для переноса без облака или дополнительной страховки.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" disabled={busyData} onClick={() => void handleExport()}>
              {busyData ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Экспортировать JSON
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              Импортировать JSON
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
              <RotateCcw size={14} /> Сбросить локальные данные
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-faint">
            Импорт мягкий: для каждой записи побеждает более свежая версия. Сброс очищает только это устройство — если
            включена синхронизация, облачные данные вернутся при следующем входе.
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
              <p className="kicker">Офлайн</p>
              <h2 className="display text-xl font-bold">Скачать треки на устройство</h2>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Страницы трека кешируются в service worker и открываются без сети. Приложение и так работает офлайн после
            первого визита; загрузка трека полезна перед поездкой или в метро.
          </p>
          {!offlineReady && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warn/25 bg-warn-soft/60 px-4 py-3 text-xs leading-relaxed text-muted">
              <CircleAlert size={15} className="mt-0.5 shrink-0 text-warn" />
              <span>
                Сейчас service worker не активен (dev-режим или первый визит). Загрузка треков станет доступна в
                опубликованной версии после первого открытия.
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
                      <p className="truncate text-sm font-semibold">{track.navTitle}</p>
                      <p className="text-[11px] text-muted">
                        {saved ? `Скачано · ${saved} ${pluralRu(saved, ["страница", "страницы", "страниц"])}` : `${trackCounts[track.id] ?? track.count} вопросов`}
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
                    {saved ? "Обновить" : "Скачать"}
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
          aria-label={`Уменьшить: ${label}`}
        >
          <Minus size={14} />
        </button>
        <span className="w-9 text-center font-mono text-sm font-bold">{value}</span>
        <button
          type="button"
          onClick={onPlus}
          disabled={!canPlus}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:text-fg disabled:opacity-40"
          aria-label={`Увеличить: ${label}`}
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
      setLocalError(caught instanceof Error ? caught.message : "Не удалось начать вход через GitHub");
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
          <p className="kicker">Устройства</p>
          <h2 className="display text-xl font-bold">Синхронизация</h2>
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
          {SYNC_LABELS[status]}
        </span>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-line bg-surface-2/50 px-4 py-4 text-sm leading-relaxed text-muted">
          В этой сборке облачная синхронизация не подключена — всё работает локально на устройстве, а перенести
          прогресс можно через экспорт и импорт JSON. Чтобы включить Supabase, задайте{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">NEXT_PUBLIC_SUPABASE_URL</code> и{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          при сборке и примените миграцию из <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11.5px]">supabase/migrations</code>.
        </div>
      ) : user ? (
        <div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5">
            <div className="flex w-full min-w-0 flex-1 items-center gap-3 sm:w-auto">
              <AccountAvatar identity={user} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">Вы вошли как {user.displayName}</p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {user.providerLabel}
                  {user.email && user.email !== user.displayName ? ` · ${user.email}` : ""}
                  {" · "}
                  Последняя синхронизация: {lastSyncedAt ? formatDateTimeRu(lastSyncedAt) : "ещё не было"}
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
                {status === "syncing" ? "Синхронизируем…" : "Синхронизировать"}
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  if (
                    window.confirm(
                      "Выйти из аккаунта и очистить данные на этом устройстве? Облачный прогресс сохранится — при следующем входе он вернётся.",
                    )
                  ) {
                    void signOutAndClear();
                  }
                }}
              >
                <LogOut size={14} /> Выйти
              </button>
            </div>
          </div>
          {(error || localError) && <InlineMessage tone="error" text={(error ?? localError) as string} />}
          <p className="mt-3 text-xs leading-relaxed text-faint">
            Слияние идёт по последнему изменению каждого элемента. Прогресс, заметки, черновики, English, mock-сессии и
            диагностика синхронизируются автоматически после изменений, при возврате во вкладку и раз в две минуты.
          </p>
        </div>
      ) : (
        <div>
          <p className="text-sm leading-relaxed text-muted">
            Войдите, чтобы прогресс с телефона и ноутбука был общим. Гостевой прогресс на этом устройстве
            сохранится и сольётся с облачным после входа.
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
                Войти через GitHub
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                Потребуется подтвердить доступ на GitHub. Пароль от GitHub приложению не передаётся.
              </p>
            </div>
            <form onSubmit={(event) => void handleEmail(event)}>
              <label htmlFor="sync-email" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Mail size={13} /> Или войти по email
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
                  {sendingEmail ? <Loader2 size={14} className="animate-spin" /> : "Получить ссылку"}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                Пришлём одноразовую ссылку для входа. В Supabase должен быть включён Email-провайдер.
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
