"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  Bookmark,
  ChevronDown,
  CircleSlash,
  FilterX,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import {
  LevelBadge,
  PageHeader,
  TypeBadge,
  TYPE_LABELS,
} from "@/components/bits";
import { GradeFilter } from "@/components/grade-filter";
import { useI18n, useT } from "@/components/i18n-provider";
import { localizeMeta } from "@/lib/content-i18n";
import { getDb } from "@/lib/db";
import { ALL_GRADES, matchesGrades, parseGradesParam, sameGrades, type Grade } from "@/lib/grades";
import { pluralize } from "@/lib/i18n";
import { matchScore } from "@/lib/search";
import { TRACK_SECTIONS, getSectionDef, getTopicDef } from "@/lib/taxonomy";
import { TRACKS, getTrack, type TrackId } from "@/lib/tracks";
import type { QuestionMeta, QuestionType } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type CatalogProps = {
  questions: QuestionMeta[];
};

type StatusFilter = "all" | "new" | "due" | "learning" | "mastered";

const TYPE_OPTIONS: Array<{ value: "all" | QuestionType; label: string }> = [
  { value: "all", label: "Все типы" },
  ...(Object.keys(TYPE_LABELS) as QuestionType[]).map((type) => ({
    value: type,
    label: TYPE_LABELS[type],
  })),
];

export function Catalog({ questions }: CatalogProps) {
  const { locale, t } = useI18n();
  const searchParams = useSearchParams();
  const initialTrack = searchParams.get("track");
  const initialType = searchParams.get("type");
  const initialSection = searchParams.get("section");
  const validInitialTrack: "all" | TrackId = TRACKS.some((item) => item.id === initialTrack)
    ? (initialTrack as TrackId)
    : "all";
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [track, setTrack] = useState<"all" | TrackId>(validInitialTrack);
  const [section, setSection] = useState<string>(() =>
    validInitialTrack !== "all" &&
    initialSection &&
    TRACK_SECTIONS[validInitialTrack].some((item) => item.id === initialSection)
      ? initialSection
      : "all",
  );
  const [type, setType] = useState<"all" | QuestionType>(
    TYPE_OPTIONS.some((option) => option.value === initialType) ? (initialType as QuestionType) : "all",
  );
  const [grades, setGrades] = useState<Grade[]>(() => parseGradesParam(searchParams.get("levels")));
  const [status, setStatus] = useState<StatusFilter>("all");
  const [mustKnowOnly, setMustKnowOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [importantOnly, setImportantOnly] = useState(false);
  const [visible, setVisible] = useState(36);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const now = useNow();

  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const bookmarks = useLiveQuery(() => getDb().bookmarks.toArray(), [], undefined);
  const progressMap = useMemo(
    () => new Map((progress ?? []).map((item) => [item.id, item])),
    [progress],
  );
  const bookmarkSet = useMemo(
    () => new Set((bookmarks ?? []).filter((item) => item.bookmarked === 1).map((item) => item.id)),
    [bookmarks],
  );
  const importantSet = useMemo(
    () => new Set((bookmarks ?? []).filter((item) => item.important === 1).map((item) => item.id)),
    [bookmarks],
  );

  const trackCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const question of questions) map.set(question.track, (map.get(question.track) ?? 0) + 1);
    return map;
  }, [questions]);

  const gradeCounts = useMemo(() => {
    const counts: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const question of questions) {
      if (track !== "all" && question.track !== track) continue;
      counts[question.level] += 1;
    }
    return counts;
  }, [questions, track]);

  const sectionCounts = useMemo(() => {
    if (track === "all") return [];
    const counts = new Map<string, number>();
    for (const question of questions) {
      if (question.track !== track) continue;
      counts.set(question.section, (counts.get(question.section) ?? 0) + 1);
    }
    return TRACK_SECTIONS[track]
      .map((item) => ({ ...item, count: counts.get(item.id) ?? 0 }))
      .filter((item) => item.count > 0);
  }, [questions, track]);

  const filtered = useMemo(() => {
    const rows: Array<{ question: QuestionMeta; score: number; index: number }> = [];
    questions.forEach((question, index) => {
      if (track !== "all" && question.track !== track) return;
      if (section !== "all" && question.section !== section) return;
      if (type !== "all" && question.type !== type) return;
      if (!matchesGrades(question.level, grades)) return;
      if (mustKnowOnly && !question.mustKnow) return;
      if (bookmarkedOnly && !bookmarkSet.has(question.id)) return;
      if (importantOnly && !importantSet.has(question.id)) return;

      const record = progressMap.get(question.id);
      if (status === "new" && record) return;
      if (status === "due" && !(record && now && record.dueAt <= now)) return;
      if (status === "mastered" && record?.status !== "mastered") return;
      if (status === "learning" && (!record || record.status === "mastered")) return;

      const info = getTrack(question.track);
      const sectionTitle = getSectionDef(question.track, question.section)?.title ?? "";
      const topicTitles = question.topics.map((id) => getTopicDef(id)?.title ?? "");
      const score = matchScore(
        [
          { text: question.question, weight: 5 },
          { text: question.questionEn ?? "", weight: 5 },
          { text: question.topic, weight: 3 },
          { text: question.topicEn ?? "", weight: 3 },
          { text: topicTitles.join(" "), weight: 2.5 },
          { text: topicTitles.map((title) => t(title)).join(" "), weight: 2.5 },
          { text: sectionTitle, weight: 2 },
          { text: t(sectionTitle), weight: 2 },
          { text: question.tags.join(" "), weight: 2 },
          { text: `${info?.title ?? ""} ${info?.short ?? ""}`, weight: 1 },
          { text: info ? `${t(info.title)} ${t(info.navTitle)}` : "", weight: 1 },
        ],
        deferredQuery,
      );
      if (score === 0) return;
      rows.push({ question: localizeMeta(question, locale), score, index });
    });

    const hasQuery = deferredQuery.trim().length > 0;
    rows.sort((a, b) => (hasQuery ? b.score - a.score : a.index - b.index));
    return rows.map((row) => row.question);
  }, [
    questions,
    track,
    section,
    type,
    grades,
    status,
    mustKnowOnly,
    bookmarkedOnly,
    importantOnly,
    deferredQuery,
    progressMap,
    bookmarkSet,
    importantSet,
    now,
    locale,
    t,
  ]);

  const activeFilters =
    track !== "all" ||
    section !== "all" ||
    type !== "all" ||
    !sameGrades(grades, ALL_GRADES) ||
    status !== "all" ||
    mustKnowOnly ||
    bookmarkedOnly ||
    importantOnly ||
    query.trim().length > 0;

  const resetFilters = () => {
    setQuery("");
    setTrack("all");
    setSection("all");
    setType("all");
    setGrades([...ALL_GRADES]);
    setStatus("all");
    setMustKnowOnly(false);
    setBookmarkedOnly(false);
    setImportantOnly(false);
    setVisible(36);
  };

  const shown = filtered.slice(0, visible);
  const dueLabel = t("Пора повторить");

  return (
    <div>
      <PageHeader
        kicker={t("База знаний")}
        title={t("База вопросов")}
        description={`${questions.length} ${pluralize(locale, questions.length, {
          ru: ["вопрос", "вопроса", "вопросов"],
          en: ["question", "questions"],
        })} ${t("для Senior Fullstack: JavaScript, React, Next.js, Node.js, базы данных, архитектура, system design, инженерия и English.")}`}
      />

      <div className="card-flat p-4 sm:p-5">
        {/* Search */}
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisible(36);
            }}
            type="search"
            className="input !h-12 !rounded-xl !pl-11 !pr-11 text-[15px]"
            placeholder={t("Поиск: замыкания, event loop, RSC, индексы, идемпотентность…")}
            aria-label={t("Поиск по базе вопросов")}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-faint transition-colors hover:bg-surface-2 hover:text-fg"
              aria-label={t("Очистить поиск")}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Tracks */}
        <div className="no-scrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button
            type="button"
            onClick={() => {
              setTrack("all");
              setSection("all");
              setVisible(36);
            }}
            className={clsx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              track === "all"
                ? "border-fg bg-fg text-bg"
                : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
            )}
          >
            {t("Все треки")}
            <span className={clsx("font-mono text-[10px]", track === "all" ? "opacity-70" : "text-faint")}>
              {questions.length}
            </span>
          </button>
          {TRACKS.map((item) => {
            const active = track === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTrack(item.id);
                  setSection("all");
                  setVisible(36);
                }}
                className={clsx(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: active ? "currentColor" : item.color }}
                />
                {t(item.navTitle)}
                <span className={clsx("font-mono text-[10px]", active ? "opacity-70" : "text-faint")}>
                  {trackCounts.get(item.id) ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Подтемы выбранного трека */}
        {track !== "all" && sectionCounts.length > 1 && (
          <div className="no-scrollbar -mx-1 mt-2 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
            <span className="shrink-0 pr-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
              {t("Подтемы")}
            </span>
            <button
              type="button"
              onClick={() => {
                setSection("all");
                setVisible(36);
              }}
              aria-pressed={section === "all"}
              className={clsx(
                "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                section === "all"
                  ? "border-fg bg-fg text-bg"
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {t("Все подтемы")}
            </button>
            {sectionCounts.map((item) => (
              <button
                key={item.id}
                type="button"
                title={t(item.description)}
                onClick={() => {
                  setSection(item.id);
                  setVisible(36);
                }}
                aria-pressed={section === item.id}
                className={clsx(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  section === item.id
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {t(item.title)}
                <span className={clsx("font-mono text-[10px]", section === item.id ? "opacity-70" : "text-faint")}>
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            className="btn btn-secondary btn-sm lg:hidden"
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal size={14} />
            {t("Фильтры")}
            <ChevronDown size={14} className={clsx("transition-transform", filtersOpen && "rotate-180")} />
          </button>

          <div
            className={clsx(
              "w-full flex-wrap items-center gap-2 lg:flex lg:w-auto lg:flex-1",
              filtersOpen ? "mt-2 flex lg:mt-0" : "hidden",
            )}
          >
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value as "all" | QuestionType);
                setVisible(36);
              }}
              className="input !h-9 !w-auto !py-1.5 !pr-8 !text-xs font-semibold"
              aria-label={t("Тип вопроса")}
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
            <GradeFilter
              compact
              value={grades}
              counts={gradeCounts}
              onChange={(next) => {
                setGrades(next);
                setVisible(36);
              }}
            />
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as StatusFilter);
                setVisible(36);
              }}
              className="input !h-9 !w-auto !py-1.5 !pr-8 !text-xs font-semibold"
              aria-label={t("Статус изучения")}
            >
              <option value="all">{t("Любой статус")}</option>
              <option value="new">{t("Новые")}</option>
              <option value="due">{dueLabel}</option>
              <option value="learning">{t("В процессе")}</option>
              <option value="mastered">{t("Освоено")}</option>
            </select>
            <button
              type="button"
              onClick={() => setMustKnowOnly((value) => !value)}
              aria-pressed={mustKnowOnly}
              className={clsx(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
                mustKnowOnly
                  ? "border-accent bg-accent-soft text-fg"
                  : "border-line bg-surface text-muted hover:text-fg",
              )}
            >
              Must know
            </button>
            <button
              type="button"
              onClick={() => setBookmarkedOnly((value) => !value)}
              aria-pressed={bookmarkedOnly}
              className={clsx(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
                bookmarkedOnly
                  ? "border-accent bg-accent-soft text-fg"
                  : "border-line bg-surface text-muted hover:text-fg",
              )}
            >
              <Bookmark size={13} className={bookmarkedOnly ? "fill-accent text-accent" : ""} />
              {t("Избранное")}
            </button>
            <button
              type="button"
              onClick={() => {
                setImportantOnly((value) => !value);
                setVisible(36);
              }}
              aria-pressed={importantOnly}
              className={clsx(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
                importantOnly
                  ? "border-warn/45 bg-warn-soft text-fg"
                  : "border-line bg-surface text-muted hover:text-fg",
              )}
            >
              <Star size={13} className={importantOnly ? "fill-warn text-warn" : ""} />
              {t("Важное")}
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-muted" aria-live="polite">
              {progress === undefined
                ? "…"
                : `${filtered.length} ${pluralize(locale, filtered.length, {
                    ru: ["вопрос", "вопроса", "вопросов"],
                    en: ["question", "questions"],
                  })}`}
            </span>
            {activeFilters && (
              <button type="button" onClick={resetFilters} className="btn btn-ghost btn-sm !px-2">
                <FilterX size={14} />
                <span className="hidden sm:inline">{t("Сбросить")}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {shown.length === 0 ? (
        <div className="card-flat mt-4 flex flex-col items-center gap-3 px-6 py-14 text-center">
          <CircleSlash size={24} className="text-faint" />
          <h2 className="display text-xl font-bold">
            {questions.length === 0 ? t("База вопросов наполняется") : t("Ничего не нашлось")}
          </h2>
          <p className="max-w-md text-sm text-muted">
            {questions.length === 0
              ? t("Контент ещё не добавлен в этой сборке.")
              : t(
                  "Попробуйте изменить запрос или сбросить фильтры. Поиск идёт по формулировке, теме и тегам.",
                )}
          </p>
          {activeFilters && questions.length > 0 && (
            <button type="button" onClick={resetFilters} className="btn btn-secondary btn-sm">
              {t("Сбросить фильтры")}
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-4 grid gap-2.5">
            {shown.map((question) => {
              const record = progressMap.get(question.id);
              const isBookmarked = bookmarkSet.has(question.id);
              const isImportant = importantSet.has(question.id);
              const isDue = Boolean(record && now && record.dueAt <= now);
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
                        <span className="font-semibold text-fg">
                          {t(getTrack(question.track)?.navTitle ?? question.track)}
                        </span>
                        <span className="text-faint">·</span>
                        <span>{question.topic}</span>
                        {isImportant && (
                          <Star size={12} className="fill-warn text-warn" aria-label={t("Важное")} />
                        )}
                        {isBookmarked && (
                          <Bookmark size={12} className="fill-accent text-accent" aria-label={t("В избранном")} />
                        )}
                      </div>
                      <p className="mt-1 text-[15.5px] font-semibold leading-snug text-fg transition-colors group-hover:text-accent sm:text-base">
                        {question.question}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <LevelBadge level={question.level} />
                        {(question.type !== "theory" || question.mustKnow) && (
                          <TypeBadge type={question.type} />
                        )}
                        {question.mustKnow && question.type === "theory" && (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-fg">
                            must know
                          </span>
                        )}
                        {question.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className={clsx("text-[11px] text-faint")}>
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
                      <StatusPill record={record} isDue={isDue} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {visible < filtered.length && (
            <div className="mt-5 flex justify-center">
              <button type="button" onClick={() => setVisible((value) => value + 36)} className="btn btn-secondary">
                {t("Показать ещё · осталось {count}", { count: filtered.length - visible })}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatusPill({
  record,
  isDue,
}: {
  record:
    | {
        dueAt: number;
        status: string;
        lastResult?: string;
      }
    | undefined;
  isDue: boolean;
}) {
  const t = useT();
  if (!record) {
    return <span className="chip !py-0.5 !text-[10.5px]">{t("Новый")}</span>;
  }
  if (isDue) {
    return (
      <span className="chip !border-accent/30 !bg-accent-soft !py-0.5 !text-[10.5px] !font-semibold !text-fg">
        {t("Пора повторить")}
      </span>
    );
  }
  if (record.status === "mastered") {
    return (
      <span className="chip !border-good/30 !bg-good-soft !py-0.5 !text-[10.5px] !font-semibold !text-good">
        {t("Освоено")}
      </span>
    );
  }
  return (
    <span className="chip !border-info/25 !bg-info-soft !py-0.5 !text-[10.5px] !font-semibold !text-info">
      {t("В процессе")}
    </span>
  );
}
