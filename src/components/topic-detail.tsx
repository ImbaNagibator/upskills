"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, BookOpen, Play, Star } from "lucide-react";
import { PageHeader, TrackDot, TypeBadge } from "@/components/bits";
import { GradeFilter } from "@/components/grade-filter";
import { useI18n } from "@/components/i18n-provider";
import { localizeMeta } from "@/lib/content-i18n";
import { getDb } from "@/lib/db";
import {
  ALL_GRADES,
  GRADE_LABELS,
  gradesToParam,
  matchesGrades,
  normalizeGrades,
  type Grade,
} from "@/lib/grades";
import { pluralize } from "@/lib/i18n";
import { getTrack, type TrackId } from "@/lib/tracks";
import type { QuestionMeta } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type TopicInfo = {
  id: string;
  title: string;
  description: string;
  gradeCounts: Record<Grade, number>;
  trackIds: TrackId[];
};

type TopicDetailProps = {
  topic: TopicInfo;
  questions: QuestionMeta[];
};

type StatusFilter = "all" | "new" | "due" | "learning" | "mastered";

export function TopicDetail({ topic, questions }: TopicDetailProps) {
  const { locale, t } = useI18n();
  const [grades, setGrades] = useState<Grade[]>([...ALL_GRADES]);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [visible, setVisible] = useState(40);
  const now = useNow();
  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const progressMap = useMemo(
    () => new Map((progress ?? []).map((item) => [item.id, item])),
    [progress],
  );

  const localizedQuestions = useMemo(
    () => questions.map((item) => localizeMeta(item, locale)),
    [questions, locale],
  );

  const effectiveGrades = normalizeGrades(grades);
  const levelsParam = gradesToParam(effectiveGrades);
  const reviewHref = `/review/?topic=${encodeURIComponent(topic.id)}&levels=${encodeURIComponent(levelsParam)}`;
  const newHref = `${reviewHref}&mode=new`;

  const filtered = useMemo(() => {
    return localizedQuestions.filter((question) => {
      if (!matchesGrades(question.level, effectiveGrades)) return false;
      const record = progressMap.get(question.id);
      if (status === "new" && record) return false;
      if (status === "due" && !(record && now && record.dueAt <= now)) return false;
      if (status === "mastered" && record?.status !== "mastered") return false;
      if (status === "learning" && (!record || record.status === "mastered")) return false;
      return true;
    });
  }, [localizedQuestions, effectiveGrades, status, progressMap, now]);

  const selectedCount = localizedQuestions.filter((question) => matchesGrades(question.level, effectiveGrades)).length;
  const masteredCount = localizedQuestions.filter(
    (question) =>
      matchesGrades(question.level, effectiveGrades) && progressMap.get(question.id)?.status === "mastered",
  ).length;
  const dueCount = now
    ? localizedQuestions.filter((question) => {
        if (!matchesGrades(question.level, effectiveGrades)) return false;
        const record = progressMap.get(question.id);
        return Boolean(record && record.dueAt <= now);
      }).length
    : 0;
  const shown = filtered.slice(0, visible);

  return (
    <div className="mx-auto max-w-5xl">
      <nav className="mb-4 flex items-center gap-2 text-xs text-muted" aria-label={t("Хлебные крошки")}>
        <Link href="/topics/" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          <ArrowLeft size={13} /> {t("Темы")}
        </Link>
        <span className="text-faint">/</span>
        <span className="text-fg">{t(topic.title)}</span>
      </nav>

      <PageHeader
        kicker={t("Сквозная тема")}
        title={t(topic.title)}
        description={t(topic.description)}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={reviewHref} className="btn btn-primary">
              <Play size={15} /> {t("Тренировать тему")}
            </Link>
            <Link href={newHref} className="btn btn-secondary">
              <BookOpen size={15} /> {t("Учить новые")}
            </Link>
          </div>
        }
      />

      <div className="card-flat p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <GradeFilter
              value={effectiveGrades}
              onChange={(next) => {
                setGrades(next);
                setVisible(40);
              }}
              counts={topic.gradeCounts}
              showPresets
            />
          </div>
          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-muted lg:w-56">
            {t("Статус")}
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as StatusFilter);
                setVisible(40);
              }}
              className="input !h-9 w-full !py-1.5 !pr-8 !text-xs font-semibold"
            >
              <option value="all">{t("Все вопросы")}</option>
              <option value="new">{t("Новые")}</option>
              <option value="due">{t("Пора повторить")}</option>
              <option value="learning">{t("В процессе")}</option>
              <option value="mastered">{t("Освоено")}</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span>
            {t("По выбранным грейдам:")} <b className="text-fg">{selectedCount}</b>{" "}
            {pluralize(locale, selectedCount, {
              ru: ["вопрос", "вопроса", "вопросов"],
              en: ["question", "questions"],
            })}
          </span>
          <span>
            {t("Освоено:")} <b className="text-fg">{masteredCount}</b>
          </span>
          <span>
            {t("Пора повторить:")} <b className="text-fg">{dueCount}</b>
          </span>
          <span className="inline-flex flex-wrap items-center gap-1.5">
            {topic.trackIds.map((trackId) => (
              <span key={trackId} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px]">
                <TrackDot track={trackId} />
                {t(getTrack(trackId)?.navTitle ?? trackId)}
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="mb-2 mt-5 flex items-center justify-between gap-3 text-xs text-muted">
        <span>
          {t("Показано {count}", { count: filtered.length })}{" "}
          {pluralize(locale, filtered.length, {
            ru: ["вопрос", "вопроса", "вопросов"],
            en: ["question", "questions"],
          })}
        </span>
        <span className="hidden sm:inline">
          {t("Нажмите на вопрос, чтобы открыть подробный разбор")}
        </span>
      </div>

      {shown.length === 0 ? (
        <div className="card-flat px-6 py-10 text-center">
          <p className="font-semibold">{t("В этой выборке нет вопросов")}</p>
          <p className="mt-1 text-sm text-muted">
            {t(
              "Сбросьте фильтр статуса или выберите больше грейдов — вопросы этой темы появятся здесь.",
            )}
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm mt-4"
            onClick={() => {
              setStatus("all");
              setGrades([...ALL_GRADES]);
            }}
          >
            {t("Сбросить фильтры")}
          </button>
        </div>
      ) : (
        <>
          <ul className="grid gap-2.5">
            {shown.map((question) => {
              const record = progressMap.get(question.id);
              const isDue = Boolean(record && now && record.dueAt <= now);
              const statusText = !record
                ? t("Новый")
                : isDue
                  ? t("Пора повторить")
                  : record.status === "mastered"
                    ? t("Освоено")
                    : t("В процессе");
              return (
                <li key={question.id}>
                  <Link
                    href={`/questions/${question.id}/`}
                    className="card-flat group flex items-start gap-3.5 p-4 transition-all hover:border-line-strong hover:bg-elevated hover:shadow-[var(--shadow-card)] sm:p-5"
                  >
                    <span
                      className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold"
                      style={{
                        color: getTrack(question.track)?.color,
                        backgroundColor: `color-mix(in srgb, ${getTrack(question.track)?.color ?? "#888"} 13%, transparent)`,
                      }}
                    >
                      {getTrack(question.track)?.short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                          <TrackDot track={question.track} />
                          {t(getTrack(question.track)?.navTitle ?? question.track)}
                        </span>
                        <span className="text-faint">·</span>
                        <span>{question.topic}</span>
                      </div>
                      <p className="mt-1 text-[15px] font-semibold leading-snug text-fg transition-colors group-hover:text-accent sm:text-base">
                        {question.question}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className={clsx(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide",
                            question.level === "junior" && "bg-good-soft text-good",
                            question.level === "middle" && "border border-line bg-surface-2 text-muted",
                            question.level === "senior" && "bg-ink text-ink-fg",
                          )}
                        >
                          {GRADE_LABELS[question.level]}
                        </span>
                        <TypeBadge type={question.type} />
                        {question.mustKnow && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-fg">
                            <Star size={10} className="fill-accent text-accent" /> {t("must know")}
                          </span>
                        )}
                        {question.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="text-[11px] text-faint">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="hidden shrink-0 rounded-full border border-line bg-surface px-2.5 py-1 text-[10.5px] font-semibold text-muted sm:inline-flex">
                      {statusText}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {visible < filtered.length && (
            <div className="mt-5 flex justify-center">
              <button type="button" className="btn btn-secondary" onClick={() => setVisible((value) => value + 40)}>
                {t("Показать ещё · осталось {count}", { count: filtered.length - visible })}
              </button>
            </div>
          )}
          <div className="mt-5 flex justify-center">
            <Link href={reviewHref} className="btn btn-primary">
              {t("Тренировать тему")} <ArrowRight size={16} />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
