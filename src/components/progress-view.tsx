"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Gauge,
  Mic,
  Star,
  Target,
  TrendingDown,
} from "lucide-react";
import { LevelBadge, PageHeader, ProgressBar, TrackDot, formatDate, formatDateTime } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import { localizeMeta } from "@/lib/content-i18n";
import { getDb, type ActivityRecord, type AssessmentRecord, type BookmarkRecord } from "@/lib/db";
import { pluralize } from "@/lib/i18n";
import { DAY_MS, calculateStreak, startOfDay } from "@/lib/srs";
import { TRACKS, getTrack } from "@/lib/tracks";
import type { QuestionMeta } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type ProgressViewProps = {
  questions: QuestionMeta[];
  tasksTotal: number;
};

const HEATMAP_WEEKS = 12;

function shiftDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

function buildHeatmap(activity: ActivityRecord[], now: number) {
  const today = startOfDay(now);
  const weekday = (new Date(today).getDay() + 6) % 7; // Пн = 0
  const start = shiftDays(today, -(HEATMAP_WEEKS * 7 - 1 + weekday));
  const counts = new Map<string, number>();
  for (const event of activity) {
    if (event.kind !== "review" && event.kind !== "english") continue;
    const key = new Date(startOfDay(event.at)).toDateString();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const cells: Array<{ timestamp: number; count: number; isFuture: boolean }> = [];
  for (let i = 0; i < HEATMAP_WEEKS * 7 + weekday; i += 1) {
    const timestamp = shiftDays(start, i);
    cells.push({
      timestamp,
      count: counts.get(new Date(startOfDay(timestamp)).toDateString()) ?? 0,
      isFuture: timestamp > today,
    });
  }
  return cells;
}

function heatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

export function ProgressView({ questions, tasksTotal }: ProgressViewProps) {
  const { locale, t } = useI18n();
  const now = useNow();
  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const activity = useLiveQuery(() => getDb().activity.toArray(), [], undefined);
  const taskProgress = useLiveQuery(() => getDb().taskProgress.toArray(), [], undefined);
  const english = useLiveQuery(() => getDb().englishProgress.toArray(), [], undefined);
  const assessments = useLiveQuery(
    () => getDb().assessments.orderBy("finishedAt").reverse().toArray(),
    [],
    undefined,
  );
  const mocks = useLiveQuery(() => getDb().mocks.orderBy("finishedAt").reverse().limit(5).toArray(), [], undefined);
  const bookmarks = useLiveQuery(() => getDb().bookmarks.toArray(), [], undefined);

  const loading =
    !now ||
    progress === undefined ||
    activity === undefined ||
    taskProgress === undefined ||
    english === undefined ||
    assessments === undefined ||
    mocks === undefined ||
    bookmarks === undefined;

  const progressList = useMemo(() => progress ?? [], [progress]);
  const questionMap = useMemo(() => {
    const map = new Map<string, QuestionMeta>();
    for (const item of questions) {
      const localized = localizeMeta(item, locale);
      map.set(localized.id, localized);
    }
    return map;
  }, [questions, locale]);

  const reviewed = progressList.length;
  const mastered = progressList.filter((item) => item.status === "mastered").length;
  const due = now ? progressList.filter((item) => item.dueAt <= now).length : 0;
  const solvedTasks = (taskProgress ?? []).filter((item) => item.status === "solved").length;
  const englishSeen = (english ?? []).length;
  const englishMastered = (english ?? []).filter((item) => item.status === "mastered").length;
  const streak = now
    ? calculateStreak(
        (activity ?? []).filter((event) => event.kind !== "assessment").map((event) => event.at),
        now,
      )
    : 0;
  const heatmap = useMemo(() => (now ? buildHeatmap(activity ?? [], now) : []), [activity, now]);
  const heatmapTotal = heatmap.reduce((sum, cell) => sum + cell.count, 0);
  const kindOfDay = (timestamp: number) => formatDate(timestamp, locale);

  const weak = useMemo(
    () =>
      progressList
        .filter((item) => item.lastResult === "dont" || item.lastResult === "again" || item.lapses > 0)
        .map((item) => ({
          record: item,
          weight: (item.lastResult === "dont" ? 3 : item.lastResult === "again" ? 2 : 1) * (item.lapses + 1),
        }))
        .sort((a, b) => b.weight - a.weight || (b.record.lastReviewedAt ?? 0) - (a.record.lastReviewedAt ?? 0))
        .slice(0, 8)
        .map(({ record }) => ({ record, question: questionMap.get(record.id) })),
    [progressList, questionMap],
  );

  const importantItems = useMemo(
    () =>
      (bookmarks ?? [])
        .filter((item) => item.important === 1)
        .map((item) => ({ record: item, question: questionMap.get(item.id) }))
        .filter(
          (entry): entry is { record: BookmarkRecord; question: QuestionMeta } => Boolean(entry.question),
        )
        .sort((a, b) => b.record.updatedAt - a.record.updatedAt),
    [bookmarks, questionMap],
  );

  const latestAssessment = assessments?.[0];
  const trackStats = TRACKS.map((track) => {
    const total = questions.filter((question) => question.track === track.id).length;
    const seen = progressList.filter((item) => item.track === track.id).length;
    const masteredInTrack = progressList.filter(
      (item) => item.track === track.id && item.status === "mastered",
    ).length;
    const dueInTrack = now
      ? progressList.filter((item) => item.track === track.id && item.dueAt <= now).length
      : 0;
    return { track, total, seen, mastered: masteredInTrack, due: dueInTrack };
  });

  return (
    <div>
      <PageHeader
        kicker={t("Аналитика")}
        title={t("Прогресс")}
        description={t(
          "Не про то, сколько вы прочитали, а про то, что осталось в голове. Здесь видно освоенные темы, слабые места и результаты стартовой диагностики.",
        )}
        action={
          <Link href="/assessment/" className="btn btn-secondary btn-sm">
            <Gauge size={15} /> {t("Диагностика")}
          </Link>
        }
      />

      {loading ? (
        <div className="grid gap-4">
          <div className="h-28 animate-pulse-soft rounded-2xl bg-surface-2" />
          <div className="h-64 animate-pulse-soft rounded-2xl bg-surface-2" />
        </div>
      ) : (
        <>
          {/* Summary */}
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              icon={<CalendarDays size={17} />}
              label={t("Серия")}
              value={`${streak} ${pluralize(locale, streak, {
                ru: ["день", "дня", "дней"],
                en: ["day", "days"],
              })}`}
              accent
            />
            <StatCard
              icon={<CheckCircle2 size={17} />}
              label={t("Освоено вопросов")}
              value={`${mastered} / ${questions.length}`}
              hint={`${reviewed} ${t("начато")}`}
            />
            <StatCard
              icon={<Target size={17} />}
              label={t("Пора повторить")}
              value={String(due)}
              hint={due > 0 ? t("есть очередь на сегодня") : t("очередь пуста")}
            />
            <StatCard
              icon={<Mic size={17} />}
              label={t("Практика")}
              value={`${solvedTasks} / ${tasksTotal}`}
              hint={t("задач решено")}
            />
          </section>

          {/* Activity heatmap */}
          <section className="card-flat mt-4 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="kicker mb-1">{t("Активность")}</p>
                <h2 className="display text-2xl font-bold">
                  {t("Последние {count} недель", { count: HEATMAP_WEEKS })}
                </h2>
              </div>
              <p className="text-xs text-muted">
                {heatmapTotal}{" "}
                {pluralize(locale, heatmapTotal, {
                  ru: ["повторение", "повторения", "повторений"],
                  en: ["review", "reviews"],
                })}{" "}
                · {t("English тоже считается")}
              </p>
            </div>
            <div className="thin-scroll overflow-x-auto pb-1">
              <div className="flex min-w-[560px] gap-[3px]">
                <div className="mr-1.5 grid grid-rows-7 gap-[3px] text-[10px] text-faint">
                  <span />
                  <span className="flex items-center">{t("Вт")}</span>
                  <span />
                  <span className="flex items-center">{t("Чт")}</span>
                  <span />
                  <span className="flex items-center">{t("Сб")}</span>
                  <span />
                </div>
                <div className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]">
                  {heatmap.map((cell) => (
                    <div
                      key={cell.timestamp}
                      title={`${kindOfDay(cell.timestamp)}: ${cell.count} ${pluralize(locale, cell.count, {
                        ru: ["повторение", "повторения", "повторений"],
                        en: ["review", "reviews"],
                      })}`}
                      className={clsx(
                        "aspect-square w-full min-w-[12px] rounded-[3px] border",
                        cell.count === 0 && "border-line bg-surface-2/60",
                        cell.count > 0 && "border-transparent",
                        cell.isFuture && "opacity-35",
                      )}
                      style={
                        cell.count > 0
                          ? {
                              backgroundColor: `color-mix(in srgb, var(--accent) ${[0, 28, 48, 72, 100][heatLevel(cell.count)]}%, var(--surface-2))`,
                            }
                          : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10.5px] text-faint">
              {t("меньше")}
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className="h-2.5 w-2.5 rounded-[3px] border border-line"
                  style={{
                    backgroundColor:
                      level === 0
                        ? "var(--surface-2)"
                        : `color-mix(in srgb, var(--accent) ${[0, 28, 48, 72, 100][level]}%, var(--surface-2))`,
                  }}
                />
              ))}
              {t("больше")}
            </div>
          </section>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            {/* Tracks */}
            <section className="card-flat p-5 sm:p-6">
              <div className="mb-4">
                <p className="kicker mb-1">{t("По программе")}</p>
                <h2 className="display text-2xl font-bold">{t("Треки подготовки")}</h2>
              </div>
              <ul className="space-y-4">
                {trackStats.map(({ track, total, seen, mastered: masteredInTrack, due: dueInTrack }) => (
                  <li key={track.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                      <Link
                        href={`/catalog/?track=${track.id}`}
                        className="inline-flex min-w-0 items-center gap-2 font-semibold transition-colors hover:text-accent"
                      >
                        <TrackDot track={track.id} />
                        <span className="truncate">{t(track.navTitle)}</span>
                        {dueInTrack > 0 && (
                          <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-fg">
                            {t("{count} к повтору", { count: dueInTrack })}
                          </span>
                        )}
                      </Link>
                      <span className="shrink-0 font-mono text-[11px] text-muted">
                        {seen}/{total} · {t("освоено {count}", { count: masteredInTrack })}
                      </span>
                    </div>
                    <ProgressBar value={total > 0 ? (seen / total) * 100 : 0} color={track.color} />
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
                <span className="text-muted">
                  {t("English: начато {started}, освоено {mastered}", {
                    started: englishSeen,
                    mastered: englishMastered,
                  })}
                </span>
                <Link href="/english/train/" className="font-semibold text-accent hover:underline">
                  {t("Тренировать")} →
                </Link>
              </div>
            </section>

            {/* Weak spots */}
            <div className="flex flex-col gap-4">
              <section className="card-flat p-5 sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="kicker mb-1">{t("Зона роста")}</p>
                    <h2 className="display text-2xl font-bold">{t("Слабые места")}</h2>
                  </div>
                  <TrendingDown size={18} className="mt-1 text-bad" />
                </div>
                {weak.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-sm leading-relaxed text-muted">
                    {reviewed === 0
                      ? t(
                          "Пока нет данных. Ответьте на несколько вопросов и оцените себя честно — здесь появятся темы, которые стоит подтянуть.",
                        )
                      : t(
                          "Слабых мест не найдено: последние ответы были уверенными. Так держать.",
                        )}
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {weak.map(({ record, question }) => (
                      <li key={record.id}>
                        <Link
                          href={`/questions/${record.id}/`}
                          className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2"
                        >
                          <span
                            className={clsx(
                              "h-8 w-1 shrink-0 rounded-full",
                              record.lastResult === "dont" ? "bg-bad" : "bg-warn",
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-accent">
                              {question?.question ?? record.id}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                              <TrackDot track={record.track} />
                              <span>{t(getTrack(record.track)?.navTitle ?? record.track)}</span>
                              <span>·</span>
                              <span>{t("серия {count}", { count: record.reps })}</span>
                              <span>·</span>
                              <span>{t("ошибок {count}", { count: record.lapses })}</span>
                              {now > 0 && record.dueAt <= now && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold text-accent">{t("пора повторить")}</span>
                                </>
                              )}
                            </div>
                          </div>
                          {question && <LevelBadge level={question.level} />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {weak.length > 0 && (
                  <div className="mt-4 border-t border-line pt-4">
                    <Link href="/review/?mode=due" className="btn btn-secondary btn-sm w-full">
                      {t("Повторить то, что пора")} <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </section>

              {/* Mock history */}
              {(mocks ?? []).length > 0 && (
                <section className="card-flat p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="display text-xl font-bold">{t("Последние mock-сессии")}</h2>
                    <Link href="/mock/" className="text-xs font-semibold text-accent hover:underline">
                      {t("Новая")} →
                    </Link>
                  </div>
                  <ul className="space-y-2">
                    {(mocks ?? []).map((mock) => {
                      const pct = mock.total > 0 ? Math.round((mock.score / mock.total) * 100) : 0;
                      return (
                        <li key={mock.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2/60 px-3.5 py-2.5 text-sm">
                          <span className="text-muted">
                            {formatDate(mock.finishedAt, locale)}
                            {" · "}
                            {mock.config.tracks.length === 1
                              ? t(getTrack(mock.config.tracks[0])?.navTitle ?? mock.config.tracks[0])
                              : `${mock.config.tracks.length} ${pluralize(locale, mock.config.tracks.length, {
                                  ru: ["трека", "трека", "трека"],
                                  en: ["track", "tracks"],
                                })}`}
                          </span>
                          <span className="font-mono text-xs font-bold">
                            {mock.score}/{mock.total} · {pct}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
          </div>

          {/* Important */}
          <section id="important" className="card-flat mt-4 scroll-mt-24 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="kicker mb-1">{t("Личные ориентиры")}</p>
                <h2 className="display text-2xl font-bold">{t("Важное для себя")}</h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                  {t(
                    "Вопросы, которые вы отметили как важные или трудные. Сюда стоит возвращаться перед собеседованием и после ошибок — независимо от расписания повторений.",
                  )}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warn/30 bg-warn-soft px-3 py-1.5 text-xs font-bold text-fg">
                <Star size={14} className="fill-warn text-warn" />
                {importantItems.length}{" "}
                {pluralize(locale, importantItems.length, {
                  ru: ["вопрос", "вопроса", "вопросов"],
                  en: ["question", "questions"],
                })}
              </span>
            </div>

            {importantItems.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-line-strong px-4 py-5 text-sm leading-relaxed text-muted">
                <Star size={18} className="mt-0.5 shrink-0 text-faint" />
                <span>
                  {t(
                    "Пока ничего не отмечено. На странице вопроса, в режиме повторения или на карточке задачи нажмите",
                  )}{" "}
                  <b className="font-semibold text-fg">{t("«Отметить важным»")}</b>{" "}
                  {t(
                    "— и материал появится здесь. Отметка не меняет интервалы повторения: это ваш личный список того, что далось труднее всего.",
                  )}
                </span>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {importantItems.map(({ record, question }) => (
                  <Link
                    key={record.id}
                    href={`/questions/${question.id}/`}
                    className="group flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 transition-colors hover:border-warn/40 hover:bg-warn-soft/30"
                  >
                    <Star size={15} className="mt-1 shrink-0 fill-warn text-warn" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <TrackDot track={question.track} />
                        <span className="font-semibold text-fg">
                          {t(getTrack(question.track)?.navTitle ?? question.track)}
                        </span>
                        <span className="text-faint">·</span>
                        <span className="truncate">{question.topic}</span>
                        <LevelBadge level={question.level} />
                      </span>
                      <span className="mt-1 block text-sm font-semibold leading-snug text-fg group-hover:text-accent">
                        {question.question}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Diagnostics */}
          <section id="diagnostics" className="card-flat mt-4 scroll-mt-24 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="kicker mb-1">{t("Стартовый срез")}</p>
                <h2 className="display text-2xl font-bold">{t("Диагностика пробелов")}</h2>
              </div>
              <Link href="/assessment/" className="btn btn-secondary btn-sm">
                <Gauge size={14} /> {latestAssessment ? t("Пройти заново") : t("Пройти диагностику")}
              </Link>
            </div>

            {!latestAssessment ? (
              <div className="rounded-xl border border-dashed border-line-strong px-5 py-7 text-sm leading-relaxed text-muted">
                {t(
                  "Стартовая диагностика ещё не пройдена. Это 39 вопросов с вариантами ответа: Junior, Middle и Senior по всем трекам и English — можно выбрать один грейд или любую комбинацию. Диагностика покажет, какие темы можно считать сильными, а где начинать с основ, и займёт 5–15 минут.",
                )}
                <div className="mt-4">
                  <Link href="/assessment/" className="btn btn-primary btn-sm">
                    {t("Начать диагностику")} <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ) : (
              <DiagnosticsResult assessment={latestAssessment} now={now} />
            )}
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className={clsx("rounded-2xl border p-4 sm:p-5", accent ? "border-accent/25 bg-accent-soft/60" : "border-line bg-surface")}>
      <div className="flex items-center gap-2 text-xs font-semibold text-muted">
        <span className={accent ? "text-accent" : "text-faint"}>{icon}</span>
        {label}
      </div>
      <p className="display mt-2.5 text-2xl font-bold leading-tight sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function DiagnosticsResult({ assessment, now }: { assessment: AssessmentRecord; now: number }) {
  const { locale, t } = useI18n();
  const pct = assessment.total > 0 ? Math.round((assessment.score / assessment.total) * 100) : 0;
  const rows = Object.entries(assessment.byTrack)
    .map(([track, stats]) => ({
      track,
      ...stats,
      pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => a.pct - b.pct);
  const gaps = rows.filter((row) => row.pct < 80);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <p className="display text-5xl font-bold leading-none">{pct}%</p>
          <p className="mt-1 text-xs text-muted">
            {t("{score} из {total} верно", { score: assessment.score, total: assessment.total })}
          </p>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-muted">
          {gaps.length === 0
            ? t(
                "Все треки не ниже 80%. Отличная база — переходите к Senior-вопросам, практике кода и system design.",
              )
            : t(
                "Начинайте с тем, где результат ниже 80%: сначала база, затем практика и повторения. Сильные треки поддерживайте редкими повторениями.",
              )}
          <span className="mt-1 block text-xs text-faint">
            {t("Пройдена {date}", { date: formatDateTime(assessment.finishedAt, locale) })}
            {" · "}
            {assessment.finishedAt + 30 * DAY_MS <= now
              ? t("пора перепроверить")
              : t("перепроверить через месяц")}
          </span>
        </p>
      </div>

      <div className="mt-6 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.track}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <Link
                href={`/catalog/?track=${row.track}`}
                className="inline-flex items-center gap-2 font-semibold transition-colors hover:text-accent"
              >
                <TrackDot track={row.track as never} />
                {t(getTrack(row.track)?.navTitle ?? row.track)}
                {row.pct < 50 ? (
                  <span className="rounded-full bg-bad-soft px-1.5 py-0.5 text-[10px] font-bold text-bad">
                    {t("пробел")}
                  </span>
                ) : row.pct < 80 ? (
                  <span className="rounded-full bg-warn-soft px-1.5 py-0.5 text-[10px] font-bold text-warn">
                    {t("подтянуть")}
                  </span>
                ) : (
                  <span className="rounded-full bg-good-soft px-1.5 py-0.5 text-[10px] font-bold text-good">
                    {t("сильно")}
                  </span>
                )}
              </Link>
              <span className="font-mono text-[11px] text-muted">
                {row.correct}/{row.total} · {row.pct}%
              </span>
            </div>
            <ProgressBar
              value={row.pct}
              color={row.pct < 50 ? "var(--bad)" : row.pct < 80 ? "var(--warn)" : "var(--good)"}
            />
          </div>
        ))}
      </div>

      {gaps.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <span className="mr-1 py-1.5 text-xs font-semibold text-muted">{t("С чего начать:")}</span>
          {gaps.slice(0, 4).map((gap) => (
            <Link
              key={gap.track}
              href={`/review/?mode=new&track=${gap.track}`}
              className="btn btn-secondary btn-sm"
            >
              <BookOpen size={13} /> {t(getTrack(gap.track)?.navTitle ?? gap.track)}
            </Link>
          ))}
          <Link href="/catalog/" className="btn btn-ghost btn-sm">
            <BarChart3 size={13} /> {t("Вся база")}
          </Link>
        </div>
      )}
    </div>
  );
}
