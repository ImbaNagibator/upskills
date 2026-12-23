"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Flame,
  Gauge,
  Languages,
  ListChecks,
  Sparkles,
} from "lucide-react";
import {
  LevelBadge,
  PageHeader,
  ProgressBar,
  TrackDot,
  TypeBadge,
  formatLongDate,
} from "@/components/bits";
import { useI18n, useT } from "@/components/i18n-provider";
import {
  DEFAULT_SETTINGS,
  getDb,
  reviewedToday,
  type AssessmentRecord,
} from "@/lib/db";
import {
  ALL_GRADES,
  GRADE_LABELS,
  gradesToParam,
  matchesGrades,
  normalizeGrades,
  type Grade,
} from "@/lib/grades";
import { localizeMeta } from "@/lib/content-i18n";
import { pluralize, type TFunction } from "@/lib/i18n";
import { DAY_MS, MINUTE_MS, calculateStreak, startOfDay } from "@/lib/srs";
import { TRACKS, getTrack } from "@/lib/tracks";
import type { QuestionMeta } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type DashboardProps = {
  questions: QuestionMeta[];
  contentStats: {
    tasks: number;
    vocab: number;
    phrases: number;
    diagnostic: number;
  };
};

export function Dashboard({ questions, contentStats }: DashboardProps) {
  const { locale, t } = useI18n();
  const now = useNow();
  const localizedQuestions = useMemo(
    () => questions.map((item) => localizeMeta(item, locale)),
    [questions, locale],
  );
  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const activity = useLiveQuery(
    () => getDb().activity.where("at").aboveOrEqual(Date.now() - 400 * DAY_MS).toArray(),
    [],
    undefined,
  );
  const taskProgress = useLiveQuery(() => getDb().taskProgress.toArray(), [], undefined);
  const englishProgress = useLiveQuery(() => getDb().englishProgress.toArray(), [], undefined);
  const settings = useLiveQuery(
    async () => {
      const rows = await getDb().settings.toArray();
      const get = (key: string, fallback: number) => {
        const value = rows.find((row) => row.key === key)?.value;
        return typeof value === "number" ? value : fallback;
      };
      const rawGrades = rows.find((row) => row.key === "studyGrades")?.value;
      const parsedGrades = Array.isArray(rawGrades) ? normalizeGrades(rawGrades) : [];
      const studyGrades: Grade[] = parsedGrades.length > 0 ? parsedGrades : [...ALL_GRADES];
      return {
        dailyGoal: get("dailyGoal", DEFAULT_SETTINGS.dailyGoal),
        newGoal: get("newGoal", DEFAULT_SETTINGS.newGoal),
        studyGrades,
      };
    },
    [],
    undefined,
  );
  const lastAssessment = useLiveQuery(
    async () => (await getDb().assessments.orderBy("finishedAt").reverse().first()) ?? null,
    [],
    undefined,
  );

  const loading =
    !now ||
    progress === undefined ||
    activity === undefined ||
    taskProgress === undefined ||
    englishProgress === undefined ||
    settings === undefined;

  const dailyGoal = settings?.dailyGoal ?? DEFAULT_SETTINGS.dailyGoal;
  const newGoal = settings?.newGoal ?? DEFAULT_SETTINGS.newGoal;
  const studyGrades = normalizeGrades(settings?.studyGrades ?? ALL_GRADES);
  const activeGrades: Grade[] = studyGrades.length > 0 ? studyGrades : [...ALL_GRADES];
  const levelsParam = gradesToParam(activeGrades);
  const scopedQuestions = localizedQuestions.filter((item) => matchesGrades(item.level, activeGrades));
  const scopedIds = new Set(scopedQuestions.map((item) => item.id));
  const progressMap = new Map((progress ?? []).map((item) => [item.id, item]));
  const due = now
    ? (progress ?? [])
        .filter((item) => item.dueAt <= now && scopedIds.has(item.id))
        .sort((a, b) => a.dueAt - b.dueAt)
    : [];
  const unseen = scopedQuestions.filter((item) => !progressMap.has(item.id));
  const dueCount = due.length;
  const doneToday = movedToday(activity, now);
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((doneToday / dailyGoal) * 100)) : 0;
  const streak = now
    ? calculateStreak(
        (activity ?? [])
          .filter((event) => event.kind !== "assessment")
          .map((event) => event.at),
        now,
      )
    : 0;
  const mastered = (progress ?? []).filter((item) => item.status === "mastered").length;
  const solvedTasks = (taskProgress ?? []).filter((item) => item.status === "solved").length;
  const englishDue = now
    ? (englishProgress ?? []).filter((item) => item.dueAt <= now).length
    : 0;
  const englishSeen = (englishProgress ?? []).length;
  const questionById = new Map(scopedQuestions.map((item) => [item.id, item]));

  const queueEntries: Array<{
    meta: QuestionMeta;
    kind: "due" | "new";
    dueAt?: number;
  }> = [];
  for (const record of due.slice(0, 4)) {
    const meta = questionById.get(record.id);
    if (meta) queueEntries.push({ meta, kind: "due", dueAt: record.dueAt });
  }
  for (const meta of unseen.slice(0, Math.max(0, 4 - queueEntries.length))) {
    queueEntries.push({ meta, kind: "new" });
  }

  const reviewLimit = Math.min(dueCount, dailyGoal);
  const newLimit = Math.min(unseen.length, newGoal);
  const primaryHref =
    dueCount > 0
      ? `/review/?mode=due&limit=${Math.max(1, dailyGoal)}&levels=${encodeURIComponent(levelsParam)}`
      : unseen.length > 0
        ? `/review/?mode=new&limit=${Math.max(1, newGoal)}&levels=${encodeURIComponent(levelsParam)}`
        : "/catalog/";
  const primaryLabel =
    dueCount > 0
      ? `${t("Повторить")}${reviewLimit ? ` · ${reviewLimit}` : ""}`
      : unseen.length > 0
        ? `${t("Учить новое")}${newLimit ? ` · ${newLimit}` : ""}`
        : t("Открыть базу");

  const heroTitle =
    doneToday >= dailyGoal
      ? t("План на сегодня закрыт.")
      : dueCount > 0
        ? t("Начнём с того, что уже пора повторить.")
        : t("Свободный день. Возьмите одну новую тему.");

  return (
    <div>
      <PageHeader
        kicker={now ? formatLongDate(now, locale) : t("Сегодня")}
        title={t("Сегодня")}
        description={t(
          "Короткая сессия каждый день важнее марафона раз в неделю. Повторите то, что уже учили, и добавьте пару новых тем.",
        )}
        action={
          <Link href="/assessment/" className="btn btn-secondary btn-sm">
            <Gauge size={15} />
            {t("Диагностика")}
          </Link>
        }
      />

      {/* Hero */}
      <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, var(--line-strong) 1px, transparent 0)",
              backgroundSize: "18px 18px",
              maskImage: "linear-gradient(120deg, transparent 35%, black 100%)",
              WebkitMaskImage: "linear-gradient(120deg, transparent 35%, black 100%)",
            }}
          />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip !border-accent/30 !bg-accent-soft !text-fg">
                <Sparkles size={13} className="text-accent" />
                {t("Дневной план")}
              </span>
              {dueCount > 0 && (
                <span className="chip">
                  <CircleAlert size={13} className="text-warn" />
                  {t("Пора повторить: {count}", { count: dueCount })}
                </span>
              )}
              <Link
                href="/settings/#study"
                className="chip transition-colors hover:border-line-strong hover:text-fg"
                title={t("Изменить грейды в настройках")}
              >
                {t("Грейды:")}{" "}
                {activeGrades.length === ALL_GRADES.length
                  ? t("все")
                  : activeGrades.map((grade) => GRADE_LABELS[grade]).join(" + ")}
              </Link>
            </div>

            <h2 className="display mt-5 max-w-xl text-[28px] font-bold leading-[1.12] sm:text-[36px]">
              {loading ? t("Собираем ваш день…") : heroTitle}
            </h2>

            <div className="mt-6 max-w-lg">
              <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-muted">
                  {t("Повторений сегодня:")}{" "}
                  <span className="font-bold text-fg">{loading ? "—" : doneToday}</span>{" "}
                  {t("из {total}", { total: dailyGoal })}
                </span>
                <span className="font-mono text-xs text-faint">{goalPct}%</span>
              </div>
              <ProgressBar value={loading ? 0 : goalPct} />
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href={primaryHref} className="btn btn-primary btn-lg">
                {primaryLabel}
                <ArrowRight size={17} />
              </Link>
              {dueCount > 0 && unseen.length > 0 && (
                <Link
                  href={`/review/?mode=new&limit=${Math.max(1, newGoal)}&levels=${encodeURIComponent(levelsParam)}`}
                  className="btn btn-secondary btn-lg"
                >
                  <BookOpen size={16} />
                  {t("Учить новое")}
                  {newLimit ? ` · ${newLimit}` : ""}
                </Link>
              )}
              {dueCount === 0 && unseen.length > 0 && lastAssessment && (
                <Link href="/catalog/" className="btn btn-secondary btn-lg">
                  {t("База вопросов")}
                </Link>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
              <span>
                {t("К повторению:")} <b className="text-fg">{loading ? "—" : dueCount}</b>
              </span>
              <span>
                {t("Новых в базе:")} <b className="text-fg">{loading ? "—" : unseen.length}</b>
              </span>
              <span>
                {t("Цель:")} <b className="text-fg">{dailyGoal}</b> {t("повторений и")}{" "}
                <b className="text-fg">{newGoal}</b>{" "}
                {pluralize(locale, newGoal, {
                  ru: ["новый вопрос", "новых вопроса", "новых вопросов"],
                  en: ["new question", "new questions"],
                })}
              </span>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-ink-fg sm:p-7">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full opacity-90"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--accent) 42%, transparent), transparent 68%)" }}
          />
          <div className="relative">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                {t("Ваш ритм")}
              </p>
              <Flame size={18} className="text-accent" />
            </div>
            <div className="mt-4 flex items-end gap-3">
              <span className="display text-[64px] font-bold leading-none">{loading ? "—" : streak}</span>
              <span className="pb-1.5 text-sm text-ink-muted">
                {pluralize(locale, streak, {
                  ru: ["день", "дня", "дней"],
                  en: ["day", "days"],
                })}{" "}
                {t("подряд")}
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted">
              {streak > 0
                ? t("Серия растёт, пока есть хотя бы одно повторение, задача или mock в день.")
                : t("Одно действие сегодня — и серия начнётся.")}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
              <PulseStat
                label={t("Сегодня")}
                value={loading ? "—" : doneToday}
                suffix={pluralize(locale, doneToday, {
                  ru: ["повторений", "повторений", "повторений"],
                  en: ["review", "reviews"],
                })}
              />
              <PulseStat
                label={t("Освоено")}
                value={loading ? "—" : mastered}
                suffix={pluralize(locale, mastered, {
                  ru: ["вопросов", "вопросов", "вопросов"],
                  en: ["question", "questions"],
                })}
              />
              <PulseStat
                label={t("Практика")}
                value={loading ? "—" : `${solvedTasks}/${contentStats.tasks}`}
                suffix={t("задач решено")}
              />
              <PulseStat
                label="English"
                value={loading ? "—" : englishSeen}
                suffix={t("карточек начато")}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Diagnostic */}
      <section className="mt-4">
        <DiagnosticBanner
          assessment={lastAssessment === undefined ? undefined : lastAssessment}
          loading={lastAssessment === undefined}
          diagnosticCount={contentStats.diagnostic}
        />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        {/* Queue */}
        <section className="card-flat p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="kicker mb-1">{t("Фокус")}</p>
              <h2 className="display text-2xl font-bold">{t("Что дальше")}</h2>
            </div>
            <Link href="/review/" className="btn btn-ghost btn-sm">
              {t("Вся очередь")} <ArrowUpRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((index) => (
                <div key={index} className="h-[62px] animate-pulse-soft rounded-xl bg-surface-2" />
              ))}
            </div>
          ) : queueEntries.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-line-strong px-5 py-8">
              <CheckCircle2 size={22} className="text-good" />
              <p className="font-semibold">{t("Очередь пуста — всё повторено.")}</p>
              <p className="text-sm text-muted">
                {t(
                  "Можно открыть базу и выбрать тему, которая давно интересует, или пройти mock-интервью.",
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/catalog/" className="btn btn-secondary btn-sm">
                  <BookOpen size={14} /> {t("База вопросов")}
                </Link>
                <Link href="/mock/" className="btn btn-secondary btn-sm">
                  <ListChecks size={14} /> {t("Mock-интервью")}
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {queueEntries.map((entry) => (
                <li key={entry.meta.id}>
                  <Link
                    href={`/questions/${entry.meta.id}/`}
                    className="group flex items-center gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-surface-2 sm:px-3"
                  >
                    <span
                      className={clsx(
                        "h-9 w-1 shrink-0 rounded-full",
                        entry.kind === "due" ? "bg-accent" : "bg-line-strong",
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <TrackDot track={entry.meta.track} />
                        <span className="font-semibold text-fg">
                          {t(getTrack(entry.meta.track)?.navTitle ?? entry.meta.track)}
                        </span>
                        <span className="text-faint">·</span>
                        <span className="truncate">{entry.meta.topic}</span>
                      </div>
                      <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg group-hover:text-accent">
                        {entry.meta.question}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <LevelBadge level={entry.meta.level} />
                        {(entry.meta.type === "output" || entry.meta.type === "quiz") && (
                          <TypeBadge type={entry.meta.type} />
                        )}
                        {entry.kind === "new" ? (
                          <span className="text-[11px] font-medium text-info">{t("новый вопрос")}</span>
                        ) : (
                          <span className="text-[11px] font-medium text-accent">
                            {now ? formatDue(entry.dueAt ?? now, now, t) : t("пора повторить")}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight
                      size={17}
                      className="hidden shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent sm:block"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* English */}
        <section className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full opacity-40"
            style={{ background: "radial-gradient(circle, #a98cf0, transparent 68%)" }}
          />
          <div className="relative flex-1">
            <div className="flex items-center justify-between">
              <span className="chip !border-transparent" style={{ backgroundColor: "color-mix(in srgb, #a98cf0 14%, transparent)", color: "#8a6de0" }}>
                <Languages size={13} /> {t("English for IT")}
              </span>
              <span className="text-xs font-semibold text-muted">
                {englishDue > 0
                  ? t("К повторению: {count}", { count: englishDue })
                  : t("Всё повторено")}
              </span>
            </div>
            <h2 className="display mt-4 text-2xl font-bold leading-tight">
              {t("Tech English для собеседования и работы")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t(
                "{vocab} IT-слов, {phrases} фраз для интервью, дейликов и code review. Карточки с озвучкой и интервальным повторением.",
                { vocab: contentStats.vocab, phrases: contentStats.phrases },
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/english/train/" className="btn btn-primary btn-sm">
                <Sparkles size={14} /> {t("Тренировать слова")}
              </Link>
              <Link href="/english/" className="btn btn-secondary btn-sm">
                {t("Открыть раздел")}
              </Link>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div>
              <p className="display text-xl font-bold">{contentStats.vocab}</p>
              <p className="text-[11px] text-muted">{t("слов")}</p>
            </div>
            <div>
              <p className="display text-xl font-bold">{contentStats.phrases}</p>
              <p className="text-[11px] text-muted">{t("фраз")}</p>
            </div>
            <div>
              <p className="display text-xl font-bold">24</p>
              <p className="text-[11px] text-muted">{t("правила")}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Tracks */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="kicker mb-1">{t("Программа")}</p>
            <h2 className="display text-2xl font-bold">{t("Треки подготовки")}</h2>
          </div>
          <Link href="/catalog/" className="btn btn-ghost btn-sm">
            {t("Вся база")} <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {TRACKS.map((track) => {
            const total = localizedQuestions.filter((question) => question.track === track.id).length;
            const seen = (progress ?? []).filter((item) => item.track === track.id).length;
            const masteredInTrack = (progress ?? []).filter(
              (item) => item.track === track.id && item.status === "mastered",
            ).length;
            const pct = total > 0 ? Math.round((seen / total) * 100) : 0;
            return (
              <Link
                key={track.id}
                href={`/catalog/?track=${track.id}`}
                className="card-flat group flex flex-col p-4 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[12px] font-extrabold"
                      style={{
                        color: track.color,
                        backgroundColor: `color-mix(in srgb, ${track.color} 14%, transparent)`,
                      }}
                    >
                      {track.short}
                    </span>
                    <div>
                      <p className="font-semibold leading-tight text-fg group-hover:text-accent">
                        {t(track.title)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {total}{" "}
                        {pluralize(locale, total, {
                          ru: ["вопрос", "вопроса", "вопросов"],
                          en: ["question", "questions"],
                        })}{" "}
                        · {t("освоено {count}", { count: masteredInTrack })}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight size={15} className="mt-1 shrink-0 text-faint transition-colors group-hover:text-accent" />
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[11px] text-muted">
                    <span>{loading ? "—" : t("{count} пройдено", { count: seen })}</span>
                    <span className="font-mono">{pct}%</span>
                  </div>
                  <ProgressBar value={loading ? 0 : pct} color={track.color} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function PulseStat({ label, value, suffix }: { label: string; value: string | number; suffix: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
      <p className="display mt-0.5 text-2xl font-bold">{value}</p>
      <p className="text-[11px] text-ink-muted">{suffix}</p>
    </div>
  );
}

function formatDue(dueAt: number, now: number, t: TFunction): string {
  const diff = dueAt - now;
  if (diff <= 0) return t("пора повторить");
  const days = diff / DAY_MS;
  if (days < 1) {
    const minutes = Math.max(1, Math.round(diff / MINUTE_MS));
    if (minutes < 60) return t("через {count} мин", { count: minutes });
    return t("через {count} ч", { count: Math.round(minutes / 60) });
  }
  if (days < 30) return t("через {count} дн.", { count: Math.round(days) });
  return t("через {count} мес.", { count: Math.round(days / 30) });
}

function movedToday(
  activity: Parameters<typeof reviewedToday>[0],
  now: number,
): number {
  if (!now) return 0;
  const start = startOfDay(now);
  return (activity ?? []).filter(
    (event) => event.at >= start && event.at < start + DAY_MS && (event.kind === "review" || event.kind === "english"),
  ).length;
}

function DiagnosticBanner({
  assessment,
  loading,
  diagnosticCount,
}: {
  assessment: AssessmentRecord | null | undefined;
  loading: boolean;
  diagnosticCount: number;
}) {
  const t = useT();
  if (loading || assessment === undefined) {
    return <div className="h-[92px] animate-pulse-soft rounded-2xl bg-surface-2" />;
  }

  if (!assessment) {
    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-accent/25 bg-accent-soft/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg">
            <Gauge size={19} />
          </span>
          <div>
            <h2 className="display text-xl font-bold">{t("Не знаете, с чего начать?")}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              {t(
                "Стартовая диагностика: {count} вопросов по всем трекам и English за 10–15 минут. Покажет сильные стороны и пробелы — без оценки «сдал / не сдал».",
                { count: diagnosticCount },
              )}
            </p>
          </div>
        </div>
        <Link href="/assessment/" className="btn btn-primary shrink-0">
          {t("Пройти диагностику")} <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const weakTracks = Object.entries(assessment.byTrack)
    .map(([track, stats]) => ({
      track,
      pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
      ...stats,
    }))
    .sort((a, b) => a.pct - b.pct);
  const weak = weakTracks.filter((item) => item.pct < 80).slice(0, 3);
  const pct = assessment.total > 0 ? Math.round((assessment.score / assessment.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-fg">
          <Gauge size={19} />
        </span>
        <div>
          <h2 className="display text-xl font-bold">
            {t("Диагностика: {score} из {total} · {pct}%", {
              score: assessment.score,
              total: assessment.total,
              pct,
            })}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {weak.length > 0 ? (
              <>
                {t("Слабые зоны:")}{" "}
                {weak.map((item, index) => (
                  <span key={item.track} className="font-medium text-fg">
                    {t(getTrack(item.track)?.navTitle ?? item.track)} ({item.correct}/{item.total})
                    {index < weak.length - 1 ? ", " : ""}
                  </span>
                ))}
              </>
            ) : (
              t("База ровная: всё не ниже 80%. Можно углубляться в Senior-темы и system design.")
            )}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Link href="/progress/#diagnostics" className="btn btn-secondary btn-sm">
          {t("Смотреть пробелы")}
        </Link>
        <Link href="/assessment/" className="btn btn-primary btn-sm">
          {t("Пройти заново")}
        </Link>
      </div>
    </div>
  );
}

