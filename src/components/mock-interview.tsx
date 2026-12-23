"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Clock,
  Eye,
  Mic,
  Play,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { LevelBadge, PageHeader, ProgressBar, TrackBadge, TypeBadge } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import { GradeFilter } from "@/components/grade-filter";
import { Markdown } from "@/components/markdown";
import { withBase } from "@/lib/base-path";
import type { Question } from "@/lib/content-schema";
import { saveMockSession, type MockAnswer, type MockRecord } from "@/lib/db";
import { localizeMeta, localizeQuestion } from "@/lib/content-i18n";
import { ALL_GRADES, matchesGrades, type Grade } from "@/lib/grades";
import { pluralize } from "@/lib/i18n";
import { CURATED_TOPICS } from "@/lib/taxonomy";
import { TRACKS, getTrack, type TrackId } from "@/lib/tracks";
import type { QuestionMeta } from "@/lib/types";

type MockInterviewProps = {
  questions: QuestionMeta[];
};

type Phase = "setup" | "session" | "done";
type MockConfig = { tracks: TrackId[]; count: number; minutes: number };

const COUNT_OPTIONS = [10, 15, 20, 30];
const MINUTE_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 10, label: "10 мин" },
  { value: 20, label: "20 мин" },
  { value: 30, label: "30 мин" },
  { value: 45, label: "45 мин" },
  { value: 0, label: "Без таймера" },
];
const DEFAULT_TRACKS = TRACKS.filter((track) => track.id !== "english").map((track) => track.id);

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function MockInterview({ questions }: MockInterviewProps) {
  const { locale, t } = useI18n();
  const [phase, setPhase] = useState<Phase>("setup");
  const [selectedTracks, setSelectedTracks] = useState<TrackId[]>(DEFAULT_TRACKS);
  const [grades, setGrades] = useState<Grade[]>([...ALL_GRADES]);
  const [topic, setTopic] = useState<string>("all");
  const [count, setCount] = useState(15);
  const [minutes, setMinutes] = useState(20);
  const [pool, setPool] = useState<Question[] | null>(null);
  const [queue, setQueue] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<MockAnswer[]>([]);
  const [finished, setFinished] = useState<MockRecord | null>(null);
  const [unanswered, setUnanswered] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const startedAtRef = useRef(0);
  const endsAtRef = useRef(0);
  const answersRef = useRef<MockAnswer[]>([]);
  const endingRef = useRef(false);
  const finishRef = useRef<(finalAnswers: MockAnswer[]) => Promise<void>>(async () => {});
  const configRef = useRef<MockConfig>({ tracks: DEFAULT_TRACKS, count, minutes });
  const queueRef = useRef<Question[]>([]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const localizedMetas = useMemo(
    () => questions.map((question) => localizeMeta(question, locale)),
    [questions, locale],
  );

  const trackCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const question of localizedMetas) map.set(question.track, (map.get(question.track) ?? 0) + 1);
    return map;
  }, [localizedMetas]);

  const baseCandidates = useMemo(
    () =>
      localizedMetas.filter(
        (question) =>
          selectedTracks.includes(question.track) && (topic === "all" || question.topics.includes(topic)),
      ),
    [localizedMetas, selectedTracks, topic],
  );

  const gradeCounts = useMemo(() => {
    const counts: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const question of baseCandidates) counts[question.level] += 1;
    return counts;
  }, [baseCandidates]);

  const availableCount = useMemo(
    () => baseCandidates.filter((question) => matchesGrades(question.level, grades)).length,
    [baseCandidates, grades],
  );
  const plannedCount = Math.min(count, availableCount);

  const toggleTrack = (track: TrackId) => {
    setSelectedTracks((previous) =>
      previous.includes(track) ? previous.filter((item) => item !== track) : [...previous, track],
    );
  };

  const finishMock = useCallback(async (finalAnswers: MockAnswer[]) => {
    if (endingRef.current) return;
    endingRef.current = true;
    const finishedAt = Date.now();
    const q = queueRef.current;
    setUnanswered(Math.max(0, q.length - finalAnswers.length));
    try {
      const record = await saveMockSession({
        config: configRef.current,
        answers: finalAnswers,
        startedAt: startedAtRef.current,
        finishedAt,
      });
      setFinished(record);
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("Не удалось сохранить результат"));
      setPhase("setup");
    } finally {
      endingRef.current = false;
    }
  }, [t]);

  useEffect(() => {
    finishRef.current = finishMock;
  }, [finishMock]);

  // Таймер.
  useEffect(() => {
    if (phase !== "session" || minutes === 0) return;
    const tick = () => {
      const remaining = Math.max(0, endsAtRef.current - Date.now());
      setRemainingMs(remaining);
      if (remaining <= 0 && !endingRef.current) {
        void finishRef.current(answersRef.current);
      }
    };
    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [phase, minutes]);

  const start = async () => {
    if (selectedTracks.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      let all = pool;
      if (!all) {
        const response = await fetch(withBase("/data/questions.json"));
        if (!response.ok) throw new Error(t("Не удалось загрузить базу вопросов (HTTP {status})", { status: response.status }));
        all = (await response.json()) as Question[];
        setPool(all);
      }
      const candidates = all.filter(
        (question) =>
          selectedTracks.includes(question.track) &&
          matchesGrades(question.level, grades) &&
          (topic === "all" || question.topics.includes(topic)),
      );
      if (candidates.length === 0) {
        throw new Error(t("В выбранных треках, теме и грейдах пока нет вопросов"));
      }
      const selected = shuffle(candidates).slice(0, count);
      const config: MockConfig = { tracks: [...selectedTracks], count: selected.length, minutes };
      configRef.current = config;
      queueRef.current = selected;
      setQueue(selected);
      setCurrentIndex(0);
      setRevealed(false);
      setAnswers([]);
      answersRef.current = [];
      setFinished(null);
      setUnanswered(0);
      endingRef.current = false;
      startedAtRef.current = Date.now();
      endsAtRef.current = minutes > 0 ? Date.now() + minutes * 60_000 : 0;
      setRemainingMs(minutes * 60_000);
      setPhase("session");
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("Не удалось начать mock-интервью"));
    } finally {
      setLoading(false);
    }
  };

  const current = queue[currentIndex];

  const grade = async (correct: boolean) => {
    if (!current || endingRef.current) return;
    const nextAnswer: MockAnswer = { id: current.id, track: current.track, correct };
    const nextAnswers = [...answers, nextAnswer];
    setAnswers(nextAnswers);
    answersRef.current = nextAnswers;
    if (currentIndex + 1 >= queue.length) {
      await finishMock(nextAnswers);
    } else {
      setCurrentIndex((index) => index + 1);
      setRevealed(false);
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const endEarly = () => {
    if (phase !== "session") return;
    if (window.confirm(t("Завершить mock-интервью сейчас? Неотвеченные вопросы не будут засчитаны."))) {
      void finishMock(answersRef.current);
    }
  };

  const resetToSetup = () => {
    setPhase("setup");
    setQueue([]);
    queueRef.current = [];
    setFinished(null);
    setAnswers([]);
    setError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (phase === "setup") {
    const allSelected = selectedTracks.length === TRACKS.length;
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader
          kicker={t("Симуляция интервью")}
          title={t("Mock-интервью")}
          description={t("Случайные вопросы из выбранных треков, таймер и честная самооценка. Здесь нет подсказок и мгновенной проверки: сначала отвечаете вслух, потом сверяетесь с эталоном.")}
        />

        <section className="card p-5 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="kicker mb-0.5">{t("Треки")}</p>
                  <h2 className="display text-xl font-bold">{t("Откуда брать вопросы")}</h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm !px-2.5"
                    onClick={() => setSelectedTracks(allSelected ? DEFAULT_TRACKS : TRACKS.map((track) => track.id))}
                  >
                    {allSelected ? t("Только технические") : t("Выбрать все")}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TRACKS.map((track) => {
                  const active = selectedTracks.includes(track.id);
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => toggleTrack(track.id)}
                      aria-pressed={active}
                      className={clsx(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                        active
                          ? "border-fg bg-fg text-bg"
                          : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: active ? "currentColor" : track.color }}
                      />
                      {t(track.navTitle)}
                      <span className={clsx("font-mono text-[10px]", active ? "opacity-65" : "text-faint")}>
                        {trackCounts.get(track.id) ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted">
                {t("Доступно вопросов по выбранным трекам, теме и грейдам:")}{" "}
                <b className="text-fg">{availableCount}</b>.{" "}
                {t("Вопросы выбираются случайно, без повторов внутри сессии.")}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <p className="kicker mb-1.5">{t("Количество вопросов")}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {COUNT_OPTIONS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCount(value)}
                      aria-pressed={count === value}
                      className={clsx(
                        "rounded-xl border px-2 py-2 text-sm font-bold transition-colors",
                        count === value
                          ? "border-accent bg-accent text-accent-fg"
                          : "border-line bg-surface text-muted hover:text-fg",
                      )}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="kicker mb-1.5">{t("Таймер")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {MINUTE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMinutes(option.value)}
                      aria-pressed={minutes === option.value}
                      className={clsx(
                        "rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                        minutes === option.value
                          ? "border-accent bg-accent-soft text-fg"
                          : "border-line bg-surface text-muted hover:text-fg",
                      )}
                    >
                      {t(option.label)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface-2/40 p-4 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.45fr)]">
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
              <span className="font-normal leading-relaxed text-faint">
                {t("Сузит пул вопросов до выбранной темы поверх треков.")}
              </span>
            </label>
            <div className="min-w-0">
              <GradeFilter value={grades} onChange={setGrades} counts={gradeCounts} showPresets />
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad-soft/60 px-4 py-3 text-sm">
              <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" />
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {selectedTracks.length === 0
                ? t("Выберите хотя бы один трек.")
                : plannedCount === 0
                  ? t("В выбранных треках, теме и грейдах пока нет вопросов.")
                  : t("В сессии будет {count} {questions}{suffix}.", {
                      count: plannedCount,
                      questions: pluralize(locale, plannedCount, {
                        ru: ["вопрос", "вопроса", "вопросов"],
                        en: ["question", "questions"],
                      }),
                      suffix:
                        minutes > 0
                          ? t(" · {minutes} минут", { minutes })
                          : t(" · без таймера"),
                    })}
            </p>
            <button
              type="button"
              onClick={() => void start()}
              disabled={loading || selectedTracks.length === 0 || plannedCount === 0}
              className="btn btn-primary btn-lg shrink-0"
            >
              {loading ? t("Готовим вопросы…") : t("Начать mock-интервью")}
              <Play size={16} />
            </button>
          </div>
        </section>

        <section className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: t("Отвечайте вслух"),
              text: t("Сформулируйте ответ за 60–120 секунд, как на реальном интервью. Не открывайте эталон, пока не закончите мысль."),
            },
            {
              title: t("Оценивайте честно"),
              text: t("«Ответил верно» — если назвали суть, механику и хотя бы один trade-off. Иначе — «не ответил»."),
            },
            {
              title: t("Разберите ошибки"),
              text: t("В конце — список вопросов, где вы ошиблись, и ссылки на разбор. Это и есть план на следующую сессию."),
            },
          ].map((item, index) => (
            <div key={item.title} className="card-flat p-4">
              <span className="display text-2xl font-bold text-accent">0{index + 1}</span>
              <h3 className="mt-1.5 font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (phase === "session" && current) {
    const view = localizeQuestion(current, locale);
    const timerDanger = minutes > 0 && remainingMs <= 60_000;
    const progressPct = (currentIndex / queue.length) * 100;
    const options = view.options;
    const hasOptions = Boolean(options && options.length >= 2 && current.correctOption !== undefined);

    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={endEarly} className="btn btn-ghost btn-sm !px-2">
            <ArrowLeft size={15} /> {t("Завершить")}
          </button>
          <div className="flex flex-1 items-center gap-3 sm:max-w-sm">
            <ProgressBar value={progressPct} className="flex-1" />
            <span className="shrink-0 font-mono text-xs text-muted">
              {currentIndex + 1} / {queue.length}
            </span>
          </div>
          {minutes > 0 ? (
            <span
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold",
                timerDanger ? "bg-bad-soft text-bad" : "bg-surface-2 text-fg",
              )}
              aria-live="off"
            >
              <Clock size={14} /> {formatTime(remainingMs)}
            </span>
          ) : (
            <span className="chip">
              <Mic size={13} /> {t("без таймера")}
            </span>
          )}
        </div>

        <article className="card overflow-hidden">
          <div className="p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <TrackBadge track={current.track} />
              <LevelBadge level={current.level} />
              <TypeBadge type={current.type} />
              <span className="ml-auto text-[11px] text-faint">{view.topic}</span>
            </div>

            <h1 className="display mt-4 text-[24px] font-bold leading-[1.2] sm:text-[31px]">
              {view.question}
            </h1>

            {current.code && (
              <pre className="thin-scroll mt-5 overflow-x-auto rounded-2xl border border-line bg-[var(--code-bg)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--code-fg)] sm:text-[13px]">
                <code>{current.code}</code>
              </pre>
            )}

            {hasOptions && options && (
              <div className="mt-4 grid gap-2">
                {options.map((option, index) => (
                  <div
                    key={`${index}-${option.slice(0, 12)}`}
                    className={clsx(
                      "flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed",
                      revealed && index === current.correctOption
                        ? "border-good/50 bg-good-soft/60"
                        : "border-line bg-surface",
                    )}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line bg-surface-2 text-[10px] font-bold text-muted">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span>{option}</span>
                  </div>
                ))}
              </div>
            )}

            {!revealed ? (
              <div className="mt-6 flex flex-col items-start gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm leading-relaxed text-muted">
                  {t("Сформулируйте ответ вслух. Когда закончите — откройте эталон и оцените себя.")}
                </p>
                <button type="button" onClick={() => setRevealed(true)} className="btn btn-primary btn-lg shrink-0">
                  <Eye size={17} /> {t("Показать эталон")}
                </button>
              </div>
            ) : (
              <div className="mt-6 flex flex-col items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold">{t("Вы ответили так же убедительно?")}</p>
                <div className="grid grid-cols-2 gap-2 sm:flex">
                  <button
                    type="button"
                    onClick={() => void grade(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-bad/25 bg-bad-soft/70 px-4 py-2.5 text-sm font-bold text-bad transition-colors hover:bg-bad-soft"
                  >
                    <X size={16} strokeWidth={2.6} /> {t("Не ответил")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void grade(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-good/30 bg-good-soft px-4 py-2.5 text-sm font-bold text-good transition-colors hover:bg-good-soft/80"
                  >
                    <Check size={16} strokeWidth={2.6} /> {t("Ответил верно")}
                  </button>
                </div>
              </div>
            )}
          </div>

          {revealed && (
            <div className="border-t border-line bg-surface-2/35 p-5 sm:p-7">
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
                  <h2 className="kicker mb-2.5">{t("Чек-лист ответа")}</h2>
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
                    <li key={item} className="flex items-start gap-2.5 rounded-xl border border-bad/15 bg-bad-soft/40 px-3.5 py-2.5 text-sm leading-relaxed">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </article>
      </div>
    );
  }

  if (phase === "done" && finished) {
    const pct = finished.total > 0 ? Math.round((finished.score / finished.total) * 100) : 0;
    const spentMinutes = Math.max(1, Math.round((finished.finishedAt - finished.startedAt) / 60000));
    const wrong = finished.answers.filter((answer) => !answer.correct);
    const questionById = new Map(queue.map((question) => [question.id, question]));
    const byTrack = new Map<TrackId, { correct: number; total: number }>();
    for (const answer of finished.answers) {
      const stats = byTrack.get(answer.track) ?? { correct: 0, total: 0 };
      stats.total += 1;
      if (answer.correct) stats.correct += 1;
      byTrack.set(answer.track, stats);
    }

    return (
      <div className="mx-auto max-w-3xl">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full opacity-45"
            style={{ background: "radial-gradient(circle, var(--accent), transparent 68%)" }}
          />
          <div className="relative">
            <p className="kicker mb-2">{t("Mock-интервью завершено")}</p>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
              <h1 className="display text-6xl font-bold leading-none">{pct}%</h1>
              <div className="pb-1">
                <p className="text-lg font-semibold">
                  {t("{correct} из {total} ответов верные", {
                    correct: finished.score,
                    total: finished.total,
                  })}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {t("≈ {minutes} мин", { minutes: spentMinutes })}
                  {" · "}
                  {finished.config.tracks.length === 1
                    ? t(getTrack(finished.config.tracks[0])?.navTitle ?? finished.config.tracks[0])
                    : t("{count} треков", { count: finished.config.tracks.length })}
                  {unanswered > 0
                    ? t(" · {count} {questions} без ответа", {
                        count: unanswered,
                        questions: pluralize(locale, unanswered, {
                          ru: ["вопрос", "вопроса", "вопросов"],
                          en: ["question", "questions"],
                        }),
                      })
                    : ""}
                </p>
              </div>
            </div>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
              {pct >= 80
                ? t("Сильный результат. Попробуйте увеличить сложность: больше Senior-треков, меньше времени или 30 вопросов.")
                : pct >= 55
                  ? t("Рабочий уровень. Разберите ошибки ниже и повторите слабые темы перед следующим mock.")
                  : t("Не переживайте: mock нужен, чтобы найти пробелы до реального интервью. Начните с разбора ошибок и повторений.")}
            </p>

            {byTrack.size > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[...byTrack.entries()]
                  .map(([track, stats]) => ({ track, ...stats, pct: Math.round((stats.correct / stats.total) * 100) }))
                  .sort((a, b) => a.pct - b.pct)
                  .map((row) => (
                    <div key={row.track}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: getTrack(row.track)?.color }}
                          />
                          {t(getTrack(row.track)?.navTitle ?? row.track)}
                        </span>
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
            )}

            {wrong.length > 0 && (
              <div className="mt-7">
                <h2 className="kicker mb-2.5">{t("Стоит разобрать")}</h2>
                <ul className="space-y-2">
                  {wrong.map((answer) => {
                    const question = questionById.get(answer.id);
                    return (
                      <li key={answer.id}>
                        <Link
                          href={`/questions/${answer.id}/`}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:border-line-strong"
                        >
                          <XCircle size={16} className="shrink-0 text-bad" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11px] text-muted">
                              {t(getTrack(answer.track)?.navTitle ?? answer.track)}
                            </span>
                            <span className="line-clamp-1 text-sm font-semibold group-hover:text-accent">
                              {question ? localizeQuestion(question, locale).question : answer.id}
                            </span>
                          </span>
                          <ArrowRight size={14} className="shrink-0 text-faint" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-primary btn-lg" onClick={resetToSetup}>
                <RotateCcw size={16} /> {t("Ещё одно mock-интервью")}
              </button>
              <Link href="/progress/" className="btn btn-secondary btn-lg">
                {t("Прогресс")}
              </Link>
              <Link href="/" className="btn btn-ghost btn-lg">
                {t("На главную")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
