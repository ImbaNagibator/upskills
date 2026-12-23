"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CircleHelp,
  Eye,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { LevelBadge, PageHeader, ProgressBar, TrackBadge, TypeBadge } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import { GradeFilter } from "@/components/grade-filter";
import { Markdown } from "@/components/markdown";
import { ImportantButton } from "@/components/important-button";
import { QuizOptions } from "@/components/quiz-options";
import type { Question } from "@/lib/content-schema";
import { DEFAULT_SETTINGS, getDb, reviewQuestion } from "@/lib/db";
import { withBase } from "@/lib/base-path";
import { matchesGrades, parseGradesParam, type Grade } from "@/lib/grades";
import { localizeQuestion } from "@/lib/content-i18n";
import { pluralize } from "@/lib/i18n";
import { CURATED_TOPICS, TRACK_SECTIONS, getTopicDef, isValidTopic } from "@/lib/taxonomy";
import { TRACKS, type TrackId } from "@/lib/tracks";
import type { AnswerResult } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type Mode = "due" | "new";
type Phase = "setup" | "session" | "done";
type SessionResult = { question: Question; result: AnswerResult };

function hasChoiceOptions(question: Question | undefined): boolean {
  return Boolean(
    question &&
      question.options &&
      question.options.length >= 2 &&
      question.correctOption !== undefined &&
      (question.type === "output" || question.type === "quiz" || question.type === "english"),
  );
}

const GRADE_META: Array<{
  result: AnswerResult;
  label: string;
  short: string;
  hint: string;
  key: string;
  icon: typeof X;
  className: string;
}> = [
  {
    result: "dont",
    label: "Не знаю",
    short: "Не",
    hint: "Вернём через 10 минут",
    key: "1",
    icon: X,
    className: "border-bad/25 bg-bad-soft/70 text-bad hover:bg-bad-soft",
  },
  {
    result: "again",
    label: "Повторить",
    short: "Повторить",
    hint: "Сократим интервал",
    key: "2",
    icon: RefreshCw,
    className: "border-warn/25 bg-warn-soft/70 text-warn hover:bg-warn-soft",
  },
  {
    result: "know",
    label: "Знаю",
    short: "Знаю",
    hint: "Увеличим интервал",
    key: "3",
    icon: Check,
    className: "border-good/30 bg-good-soft text-good hover:bg-good-soft/80",
  },
];

function interleaveByTrack(questions: Question[]): Question[] {
  const buckets = new Map<TrackId, Question[]>();
  for (const question of questions) {
    const list = buckets.get(question.track) ?? [];
    list.push(question);
    buckets.set(question.track, list);
  }
  const result: Question[] = [];
  let added = true;
  let index = 0;
  while (added) {
    added = false;
    for (const list of buckets.values()) {
      if (list[index]) {
        result.push(list[index]);
        added = true;
      }
    }
    index += 1;
  }
  return result;
}

export function ReviewSession() {
  const { locale, t } = useI18n();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const trackParam = searchParams.get("track");
  const sectionParam = searchParams.get("section");
  const topicParam = searchParams.get("topic");
  const levelsParam = searchParams.get("levels");
  const limitParam = Number(searchParams.get("limit") ?? "");
  const initialMode: Mode | null = modeParam === "due" || modeParam === "new" ? modeParam : null;
  const initialTrack: "all" | TrackId = TRACKS.some((track) => track.id === trackParam)
    ? (trackParam as TrackId)
    : "all";

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [track, setTrack] = useState<"all" | TrackId>(initialTrack);
  const [section, setSection] = useState<string>(() =>
    initialTrack !== "all" &&
    sectionParam &&
    TRACK_SECTIONS[initialTrack].some((item) => item.id === sectionParam)
      ? sectionParam
      : "all",
  );
  const [topic, setTopic] = useState<string>(() =>
    topicParam && isValidTopic(topicParam) ? topicParam : "all",
  );
  const [grades, setGrades] = useState<Grade[]>(() => parseGradesParam(levelsParam));
  const [notice, setNotice] = useState<string | null>(null);
  const [queue, setQueue] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [markedUnknown, setMarkedUnknown] = useState(false);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [pending, setPending] = useState<AnswerResult | null>(null);
  const [durationMinutes, setDurationMinutes] = useState(1);
  const autoStarted = useRef(false);
  const answerRef = useRef<HTMLDivElement | null>(null);
  const startedAtRef = useRef(0);

  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const settings = useLiveQuery(
    async () => {
      const rows = await getDb().settings.toArray();
      const get = (key: string, fallback: number) => {
        const value = rows.find((row) => row.key === key)?.value;
        return typeof value === "number" ? value : fallback;
      };
      return {
        dailyGoal: get("dailyGoal", DEFAULT_SETTINGS.dailyGoal),
        newGoal: get("newGoal", DEFAULT_SETTINGS.newGoal),
      };
    },
    [],
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    fetch(withBase("/data/questions.json"))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<Question[]>;
      })
      .then((data) => {
        if (!cancelled) setQuestions(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Ошибка загрузки");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const now = useNow();

  const progressMap = useMemo(
    () => new Map((progress ?? []).map((item) => [item.id, item])),
    [progress],
  );

  const matchesActiveFilters = useCallback(
    (question: Question): boolean => {
      if (track !== "all" && question.track !== track) return false;
      if (section !== "all" && question.section !== section) return false;
      if (topic !== "all" && !question.topics.includes(topic)) return false;
      if (!matchesGrades(question.level, grades)) return false;
      return true;
    },
    [track, section, topic, grades],
  );

  const available = useMemo(() => {
    if (!questions || !now) return { due: [] as Question[], fresh: [] as Question[] };
    const due = (progress ?? [])
      .filter((item) => item.dueAt <= now)
      .sort((a, b) => a.dueAt - b.dueAt)
      .map((item) => questions.find((question) => question.id === item.id))
      .filter((question): question is Question => Boolean(question && matchesActiveFilters(question)));
    const unseen = questions.filter(
      (question) => !progressMap.has(question.id) && matchesActiveFilters(question),
    );
    return {
      due,
      fresh: track === "all" ? interleaveByTrack(unseen) : unseen,
    };
  }, [questions, progress, progressMap, now, matchesActiveFilters, track]);

  const gradeCounts = useMemo(() => {
    const counts: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const question of questions ?? []) {
      if (track !== "all" && question.track !== track) continue;
      if (section !== "all" && question.section !== section) continue;
      if (topic !== "all" && !question.topics.includes(topic)) continue;
      counts[question.level] += 1;
    }
    return counts;
  }, [questions, track, section, topic]);

  const dailyGoal = settings?.dailyGoal ?? DEFAULT_SETTINGS.dailyGoal;
  const newGoal = settings?.newGoal ?? DEFAULT_SETTINGS.newGoal;
  const plannedDue = Math.min(available.due.length, dailyGoal);
  const plannedNew = Math.min(available.fresh.length, newGoal);

  const startQueue = useCallback((items: Question[]) => {
    setQueue(items);
    setCurrentIndex(0);
    setRevealed(false);
    setSelectedOption(null);
    setMarkedUnknown(false);
    setResults([]);
    setNotice(null);
    setPending(null);
    setDurationMinutes(1);
    startedAtRef.current = Date.now();
    setPhase("session");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const buildQueue = useCallback(
    (mode: Mode, limitOverride?: number): Question[] => {
      if (!questions) return [];
      const limit =
        limitOverride && limitOverride > 0
          ? limitOverride
          : mode === "due"
            ? dailyGoal
            : newGoal;
      if (mode === "due") {
        return available.due.slice(0, limit);
      }
      const unseen = questions.filter(
        (question) => !progressMap.has(question.id) && matchesActiveFilters(question),
      );
      const ordered = track === "all" ? interleaveByTrack(unseen) : unseen;
      return ordered.slice(0, limit);
    },
    [questions, progressMap, available.due, dailyGoal, newGoal, track, matchesActiveFilters],
  );

  // Автостарт при переходе по ссылке с параметром mode.
  useEffect(() => {
    if (autoStarted.current || !questions || !now || progress === undefined || settings === undefined) return;
    if (!initialMode) return;
    const items = buildQueue(
      initialMode,
      Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : undefined,
    );
    const timer = window.setTimeout(() => {
      if (autoStarted.current) return;
      autoStarted.current = true;
      if (items.length > 0) {
        startQueue(items);
      } else {
        setNotice(
          initialMode === "due"
            ? "Сейчас нет вопросов к повторению. Можно взять новые темы или вернуться позже."
            : "Новые вопросы закончились — вы прошли всю доступную базу. Отличная работа!",
        );
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [questions, now, progress, settings, initialMode, limitParam, buildQueue, startQueue]);

  const current = queue[currentIndex];

  const reveal = useCallback(() => {
    // Для вопросов с вариантами сначала нужно выбрать ответ; проверка — только по кнопке.
    if (hasChoiceOptions(current) && selectedOption === null) return;
    setMarkedUnknown(false);
    setRevealed(true);
    window.setTimeout(() => {
      answerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }, [current, selectedOption]);

  const revealUnknown = useCallback(() => {
    setSelectedOption(null);
    setMarkedUnknown(true);
    setRevealed(true);
    window.setTimeout(() => {
      answerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }, []);

  const grade = useCallback(
    async (result: AnswerResult) => {
      if (!current || pending !== null) return;
      setPending(result);
      try {
        await reviewQuestion(current.id, current.track, result);
        setResults((previous) => [...previous, { question: current, result }]);
        if (currentIndex + 1 >= queue.length) {
          setDurationMinutes(Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000)));
          setPhase("done");
          window.scrollTo({ top: 0, behavior: "auto" });
        } else {
          setCurrentIndex((index) => index + 1);
          setRevealed(false);
          setSelectedOption(null);
          setMarkedUnknown(false);
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      } finally {
        setPending(null);
      }
    },
    [current, currentIndex, pending, queue.length],
  );

  // Горячие клавиши.
  useEffect(() => {
    if (phase !== "session") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!revealed) {
        if (event.key === " " || event.key === "Enter") {
          if (target && ["BUTTON", "A", "SUMMARY"].includes(target.tagName)) return;
          event.preventDefault();
          reveal();
        }
        return;
      }
      const map: Record<string, AnswerResult> = { "1": "dont", "2": "again", "3": "know" };
      const result = map[event.key];
      if (result) {
        event.preventDefault();
        void grade(result);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, revealed, reveal, grade]);

  const resetToSetup = () => {
    setPhase("setup");
    setQueue([]);
    setResults([]);
    setRevealed(false);
    setSelectedOption(null);
    setMarkedUnknown(false);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (loadError) {
    return (
      <div className="card-flat mx-auto max-w-xl p-8 text-center">
        <CircleAlert className="mx-auto mb-3 text-bad" />
        <h1 className="display text-xl font-bold">{t("Не удалось загрузить вопросы")}</h1>
        <p className="mt-2 text-sm text-muted">{t(loadError)}</p>
        <button type="button" className="btn btn-secondary mt-4" onClick={() => window.location.reload()}>
          {t("Попробовать снова")}
        </button>
      </div>
    );
  }

  if (!questions || !now || progress === undefined || settings === undefined) {
    return (
      <div>
        <PageHeader kicker={t("Повторение")} title={t("Готовим карточки…")} />
        <div className="h-[320px] animate-pulse-soft rounded-2xl bg-surface-2" />
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader
          kicker={t("Интервальное повторение")}
          title={t("Повторение")}
          description={t("Активное припоминание: сначала ответьте вслух, затем сверьтесь с эталоном и честно оцените себя. Алгоритм покажет вопрос снова ровно тогда, когда вы начнёте его забывать.")}
        />

        {notice && (
          <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-warn/25 bg-warn-soft/70 px-4 py-3.5 text-sm leading-relaxed text-fg">
            <CircleAlert size={17} className="mt-0.5 shrink-0 text-warn" />
            <span>{t(notice)}</span>
          </div>
        )}

        <div className="card p-5 sm:p-6">
          <div>
            <p className="kicker mb-1">{t("Что повторяем")}</p>
            <h2 className="display text-2xl font-bold">{t("Выберите фокус сессии")}</h2>
          </div>

          <div className="mt-4 space-y-3 rounded-xl border border-line bg-surface-2/40 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-muted">
                {t("Трек")}
                <select
                  value={track}
                  onChange={(event) => {
                    setTrack(event.target.value as "all" | TrackId);
                    setSection("all");
                  }}
                  className="input !h-9 w-full !py-1.5 !pr-8 !text-xs font-semibold"
                >
                  <option value="all">{t("Все треки")}</option>
                  {TRACKS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t(item.navTitle)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-muted">
                {t("Подтема")}
                <select
                  value={section}
                  disabled={track === "all"}
                  onChange={(event) => setSection(event.target.value)}
                  className="input !h-9 w-full !py-1.5 !pr-8 !text-xs font-semibold disabled:opacity-55"
                >
                  <option value="all">{track === "all" ? t("Сначала выберите трек") : t("Все подтемы")}</option>
                  {track !== "all" &&
                    TRACK_SECTIONS[track].map((item) => (
                      <option key={item.id} value={item.id}>
                        {t(item.title)}
                      </option>
                    ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-muted">
                {t("Сквозная тема")}
                <select
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  className="input !h-9 w-full !py-1.5 !pr-8 !text-xs font-semibold"
                >
                  <option value="all">{t("Все темы")}</option>
                  {CURATED_TOPICS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t(item.title)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <GradeFilter value={grades} onChange={setGrades} counts={gradeCounts} showPresets />

            <p className="text-xs leading-relaxed text-muted">
              {topic !== "all"
                ? t("Тема: {topic}. ", { topic: t(getTopicDef(topic)?.title ?? topic) })
                : ""}
              {t("Можно комбинировать трек, подтему, сквозную тему и любые грейды. Сейчас в выборке")}{" "}
              <b className="text-fg">{available.due.length + available.fresh.length}</b>{" "}
              {pluralize(locale, available.due.length + available.fresh.length, {
                ru: ["вопрос", "вопроса", "вопросов"],
                en: ["question", "questions"],
              })}
              {t(": к повторению")} <b className="text-fg">{available.due.length}</b>
              {t(", новых")}{" "}
              <b className="text-fg">{available.fresh.length}</b>.
            </p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={plannedDue === 0}
              onClick={() => {
                const items = buildQueue("due");
                if (items.length) startQueue(items);
              }}
              className="group rounded-2xl border border-line bg-surface p-5 text-left transition-all hover:border-accent/50 hover:shadow-[var(--shadow-card)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <RefreshCw size={18} />
                </span>
                <span className="display text-4xl font-bold">{plannedDue}</span>
              </div>
              <h3 className="display mt-4 text-xl font-bold">{t("Пора повторить")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {available.due.length === 0
                  ? t("Сейчас ничего не ждёт повторения — приходите позже или возьмите новые темы.")
                  : t("В очереди {count}. За сессию возьмём до {goal} — дневная цель повторений.", {
                      count: available.due.length,
                      goal: dailyGoal,
                    })}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                {t("Начать повторение")} <ArrowRight size={15} />
              </span>
            </button>

            <button
              type="button"
              disabled={plannedNew === 0}
              onClick={() => {
                const items = buildQueue("new");
                if (items.length) startQueue(items);
              }}
              className="group rounded-2xl border border-line bg-surface p-5 text-left transition-all hover:border-accent/50 hover:shadow-[var(--shadow-card)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-fg">
                  <BookOpen size={18} />
                </span>
                <span className="display text-4xl font-bold">{plannedNew}</span>
              </div>
              <h3 className="display mt-4 text-xl font-bold">{t("Новые вопросы")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {available.fresh.length === 0
                  ? t("В этом треке не осталось новых вопросов — все уже начаты.")
                  : t("Доступно {count}. Возьмём до {goal} новых тем, чтобы не перегружаться.", {
                      count: available.fresh.length,
                      goal: newGoal,
                    })}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                {t("Учить новое")} <ArrowRight size={15} />
              </span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/50 px-5 py-4 text-sm text-muted">
          <span>
            {t("Хотите повторить уже пройденное вне расписания? Откройте базу и выберите трек.")}
          </span>
          <div className="flex gap-2">
            <Link href="/catalog/" className="btn btn-secondary btn-sm">
              {t("База вопросов")}
            </Link>
            <Link href="/settings/" className="btn btn-ghost btn-sm">
              {t("Настроить цель")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const know = results.filter((item) => item.result === "know").length;
    const again = results.filter((item) => item.result === "again").length;
    const dont = results.filter((item) => item.result === "dont").length;
    const total = results.length;
    const pct = total > 0 ? Math.round((know / total) * 100) : 0;
    const weak = results.filter((item) => item.result !== "know");

    return (
      <div className="mx-auto max-w-3xl">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-50"
            style={{ background: "radial-gradient(circle, var(--accent), transparent 68%)" }}
          />
          <div className="relative">
            <p className="kicker mb-2">{t("Сессия завершена")}</p>
            <h1 className="display text-3xl font-bold leading-tight sm:text-4xl">
              {pct >= 80
                ? t("Уверенная работа.")
                : pct >= 50
                  ? t("Хороший темп, есть что подтянуть.")
                  : t("Есть куда расти — это нормально.")}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {total}{" "}
              {pluralize(locale, total, {
                ru: ["вопрос", "вопроса", "вопросов"],
                en: ["question", "questions"],
              })}{" "}
              {t("· около {minutes} мин", { minutes: durationMinutes })}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <SummaryStat label={t("Знаю")} value={know} tone="good" />
              <SummaryStat label={t("Повторить")} value={again} tone="warn" />
              <SummaryStat label={t("Не знаю")} value={dont} tone="bad" />
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs text-muted">
                <span>{t("Уверенных ответов")}</span>
                <span className="font-mono">{pct}%</span>
              </div>
              <ProgressBar value={pct} />
            </div>

            {weak.length > 0 && (
              <div className="mt-6">
                <h2 className="kicker mb-2.5">{t("Стоит вернуться")}</h2>
                <ul className="space-y-2">
                  {weak.map((item) => (
                    <li key={item.question.id}>
                      <Link
                        href={`/questions/${item.question.id}/`}
                        className="group flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-line-strong"
                      >
                        <span
                          className={clsx(
                            "h-2 w-2 shrink-0 rounded-full",
                            item.result === "dont" ? "bg-bad" : "bg-warn",
                          )}
                        />
                        <span className="line-clamp-1 flex-1 text-sm font-medium group-hover:text-accent">
                          {localizeQuestion(item.question, locale).question}
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-faint" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-primary btn-lg" onClick={resetToSetup}>
                <RotateCcw size={16} /> {t("Ещё сессия")}
              </button>
              <Link href="/" className="btn btn-secondary btn-lg">
                {t("На главную")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const view = localizeQuestion(current, locale);
  const showQuiz = hasChoiceOptions(current);
  const progressPct = queue.length > 0 ? ((currentIndex + (revealed ? 0.5 : 0)) / queue.length) * 100 : 0;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Session header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <button type="button" onClick={resetToSetup} className="btn btn-ghost btn-sm !px-2">
          <ArrowLeft size={15} /> {t("Выйти")}
        </button>
        <div className="flex flex-1 items-center gap-3 sm:max-w-md">
          <ProgressBar value={progressPct} className="flex-1" />
          <span className="shrink-0 font-mono text-xs text-muted">
            {currentIndex + 1} / {queue.length}
          </span>
        </div>
        <span className="hidden text-xs text-muted sm:inline">
          {revealed ? t("1 / 2 / 3 — оценка") : t("Space — ответ")}
        </span>
      </div>

      <article className="card overflow-hidden">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <TrackBadge track={current.track} />
            <LevelBadge level={current.level} />
            <TypeBadge type={current.type} />
            {current.mustKnow && (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide">
                must know
              </span>
            )}
            <span className="ml-auto text-[11px] text-faint">{view.topic}</span>
            <ImportantButton itemKey={current.id} compact />
          </div>

          <h1 className="display mt-4 text-[24px] font-bold leading-[1.2] sm:text-[32px]">
            {view.question}
          </h1>

          {current.code && (
            <pre className="thin-scroll mt-5 overflow-x-auto rounded-2xl border border-line bg-[var(--code-bg)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--code-fg)] sm:text-[13px]">
              <code>{current.code}</code>
            </pre>
          )}

          {showQuiz && current.options && current.correctOption !== undefined && (
            <div className="mt-5">
              <QuizOptions
                options={current.options}
                correctOption={current.correctOption}
                value={selectedOption}
                onChange={(index) => setSelectedOption(index)}
                reveal={revealed}
              />
            </div>
          )}

          {!revealed && (
            <div className="mt-6 flex flex-col items-start gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-relaxed text-muted">
                {showQuiz
                  ? selectedOption === null
                    ? t("Выберите вариант и нажмите «Проверить ответ» — или нажмите «Не знаю», чтобы увидеть правильный ответ.")
                    : t("Ответ выбран. Нажмите «Проверить ответ» — только тогда появится результат.")
                  : t("Сформулируйте ответ вслух: суть, как работает, trade-offs. Потом открывайте эталон.")}
              </p>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {showQuiz && (
                  <button type="button" onClick={revealUnknown} className="btn btn-secondary btn-lg">
                    <CircleHelp size={17} /> {t("Не знаю")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={reveal}
                  disabled={showQuiz && selectedOption === null}
                  className="btn btn-primary btn-lg shrink-0"
                >
                  <Eye size={17} /> {showQuiz ? t("Проверить ответ") : t("Показать ответ")}
                </button>
              </div>
            </div>
          )}
        </div>

        {revealed && (
          <div ref={answerRef} className="scroll-mt-20 border-t border-line bg-surface-2/35 p-5 sm:p-7">
            {markedUnknown && showQuiz && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-muted" role="status">
                <CircleHelp size={16} className="mt-0.5 shrink-0" />
                <span>
                  {t("Вы отметили")} <b className="font-semibold text-fg">{t("«Не знаю»")}</b>
                  {t(". Правильный вариант подсвечен выше — разберите ответ и честно оцените себя.")}
                </span>
              </div>
            )}
            <section>
              <h2 className="kicker mb-2">{t("Коротко")}</h2>
              <p className="rounded-xl border border-accent/20 bg-accent-soft/60 px-4 py-3.5 text-[15px] font-medium leading-relaxed">
                {view.shortAnswer}
              </p>
            </section>

            <section className="mt-5">
              <h2 className="kicker mb-3">{t("Разбор")}</h2>
              <Markdown>{view.answer}</Markdown>
            </section>

            {current.rubric && current.rubric.length > 0 && (
              <section className="mt-5">
                <h2 className="kicker mb-2.5">{t("Чек-лист сильного ответа")}</h2>
                <ul className="space-y-2">
                  {current.rubric.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-5">
              <h2 className="kicker mb-2.5">{t("Частые ошибки")}</h2>
              <ul className="space-y-2">
                {view.pitfalls.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-bad/15 bg-bad-soft/40 px-3.5 py-2.5 text-sm leading-relaxed"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            {current.followUps.length > 0 && (
              <section className="mt-5">
                <h2 className="kicker mb-2.5">{t("Follow-up")}</h2>
                <div className="space-y-2">
                  {view.followUps.map((item) => (
                    <div key={item.q} className="rounded-xl border border-line bg-surface px-4 py-3">
                      <p className="text-sm font-semibold">{item.q}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </article>

      {revealed && (
        <div className="sticky bottom-[74px] z-30 mt-4 rounded-2xl border border-line bg-surface/95 p-3 shadow-[var(--shadow-card)] backdrop-blur-md lg:bottom-4">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-muted">{t("Насколько вы были близки к эталону?")}</p>
            <span className="hidden text-[11px] text-faint sm:inline">{t("клавиши 1 · 2 · 3")}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {GRADE_META.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.result}
                  type="button"
                  disabled={pending !== null}
                  onClick={() => void grade(option.result)}
                  className={clsx(
                    "flex items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm font-bold transition-colors disabled:opacity-60 sm:justify-start sm:px-4",
                    option.className,
                  )}
                >
                  <Icon size={16} strokeWidth={2.4} className="shrink-0" />
                  <span>
                    <span className="hidden sm:inline">{t(option.label)}</span>
                    <span className="sm:hidden">{t(option.short)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "good" | "warn" | "bad";
}) {
  return (
    <div
      className={clsx(
        "rounded-2xl border px-4 py-4",
        tone === "good" && "border-good/25 bg-good-soft/70",
        tone === "warn" && "border-warn/25 bg-warn-soft/70",
        tone === "bad" && "border-bad/25 bg-bad-soft/70",
      )}
    >
      <p className="display text-3xl font-bold">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-muted">{label}</p>
    </div>
  );
}
