"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleHelp,
  Gauge,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  XCircle,
} from "lucide-react";
import { GradeFilter } from "@/components/grade-filter";
import { LevelBadge, PageHeader, ProgressBar, TrackBadge, TrackDot } from "@/components/bits";
import { QuizOptions } from "@/components/quiz-options";
import { useI18n } from "@/components/i18n-provider";
import type { DiagnosticQuestion } from "@/lib/content-schema";
import { getDb, saveAssessment, type AssessmentRecord } from "@/lib/db";
import { localizeDiagnostic } from "@/lib/content-i18n";
import { ALL_GRADES, matchesGrades, type Grade } from "@/lib/grades";
import { intlLocale, pluralize } from "@/lib/i18n";
import { getTrack } from "@/lib/tracks";
import type { TrackId } from "@/lib/tracks";

type AssessmentProps = {
  questions: DiagnosticQuestion[];
};

type Phase = "landing" | "session" | "result";

export function Assessment({ questions }: AssessmentProps) {
  const { locale, t } = useI18n();
  const [phase, setPhase] = useState<Phase>("landing");
  const [selectedGrades, setSelectedGrades] = useState<Grade[]>([...ALL_GRADES]);
  const [sessionQuestions, setSessionQuestions] = useState<DiagnosticQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const [answers, setAnswers] = useState<AssessmentRecord["answers"]>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [finished, setFinished] = useState<AssessmentRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const latest = useLiveQuery(
    async () => (await getDb().assessments.orderBy("finishedAt").reverse().first()) ?? null,
    [],
    undefined,
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [phase]);

  const gradeCounts = useMemo(() => {
    const counts: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const question of questions) counts[question.level] += 1;
    return counts;
  }, [questions]);

  const availableQuestions = useMemo(
    () => questions.filter((question) => matchesGrades(question.level, selectedGrades)),
    [questions, selectedGrades],
  );

  const start = () => {
    const list = questions.filter((question) => matchesGrades(question.level, selectedGrades));
    if (list.length === 0) return;
    setSessionQuestions(list);
    setAnswers([]);
    setCurrentIndex(0);
    setSelected(null);
    setChecked(false);
    setUnknown(false);
    setFinished(null);
    setStartedAt(Date.now());
    setPhase("session");
  };

  const current = sessionQuestions[currentIndex];

  const next = async () => {
    if (!current || !checked) return;
    const answer = {
      id: current.id,
      track: current.track,
      correct: selected !== null && selected === current.correctOption,
      selected,
    };
    const nextAnswers = [...answers, answer];
    setAnswers(nextAnswers);

    if (currentIndex + 1 < sessionQuestions.length) {
      setCurrentIndex((index) => index + 1);
      setSelected(null);
      setChecked(false);
      setUnknown(false);
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    const byTrack: Record<string, { correct: number; total: number }> = {};
    for (const item of nextAnswers) {
      const stats = byTrack[item.track] ?? { correct: 0, total: 0 };
      stats.total += 1;
      if (item.correct) stats.correct += 1;
      byTrack[item.track] = stats;
    }
    setSaving(true);
    try {
      const saved = await saveAssessment({
        startedAt,
        finishedAt: Date.now(),
        answers: nextAnswers,
        byTrack,
      });
      setFinished(saved);
      setPhase("result");
    } finally {
      setSaving(false);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="card-flat mx-auto max-w-xl px-6 py-12 text-center">
        <Gauge size={24} className="mx-auto mb-3 text-faint" />
        <h1 className="display text-xl font-bold">{t("Диагностика пока недоступна")}</h1>
        <p className="mt-2 text-sm text-muted">{t("Вопросы стартового среза ещё не добавлены в эту сборку.")}</p>
      </div>
    );
  }

  if (phase === "landing") {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader
          kicker={t("Стартовая диагностика")}
          title={t("Поймите, с чего начать")}
          description={t("Небольшой срез по всем трекам подготовки. Он не заменяет собеседование и не ставит оценку — задача одна: показать, где у вас уже сильная база, а где есть пробелы, которые стоит закрыть первыми.")}
        />

        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <section className="card relative overflow-hidden p-6 sm:p-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full opacity-50"
              style={{ background: "radial-gradient(circle, var(--accent), transparent 68%)" }}
            />
            <div className="relative">
              <div className="flex flex-wrap gap-2">
                <span className="chip !border-accent/25 !bg-accent-soft !font-semibold !text-fg">
                  <Target size={13} className="text-accent" /> {availableQuestions.length}{" "}
                  {pluralize(locale, availableQuestions.length, {
                    ru: ["вопрос", "вопроса", "вопросов"],
                    en: ["question", "questions"],
                  })}
                </span>
                <span className="chip">
                  <Timer size={13} /> {t("5–15 минут")}
                </span>
                <span className="chip">{t("13 треков + English")}</span>
              </div>
              <h2 className="display mt-5 text-3xl font-bold leading-tight">
                {latest
                  ? t("Проверьте себя ещё раз")
                  : t("Сначала — карта пробелов, потом — план")}
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
                {t("В базе по одному вопросу каждого грейда на трек: Junior, Middle и Senior. Выберите, какие грейды проверять — например, только Junior, если начинаете с нуля, или Middle + Senior для перехода на сеньора. После выбора варианта нажмите «Проверить ответ» — только тогда вы увидите правильный вариант и короткое объяснение. В конце — результаты по темам и рекомендации, с каких треков начать.")}
              </p>

              <ul className="mt-5 space-y-2.5 text-sm">
                {[
                  t("Вопросы с вариантами ответа: JavaScript, TypeScript, React, Next.js, Node.js, базы данных, архитектура, system design, инженерия и English."),
                  t("Результат сохраняется в прогрессе и синхронизируется между устройствами."),
                  t("Диагностику можно проходить повторно — например, через месяц подготовки."),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-good" />
                    <span className="leading-relaxed text-muted">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-xl border border-line bg-surface-2/45 p-4">
                <p className="kicker mb-2">{t("Какие грейды проверяем")}</p>
                <GradeFilter
                  value={selectedGrades}
                  onChange={setSelectedGrades}
                  counts={gradeCounts}
                  showPresets
                />
                <p className="mt-2.5 text-xs leading-relaxed text-muted">
                  {t("В диагностику войдёт")}{" "}
                  <b className="text-fg">{availableQuestions.length}</b>{" "}
                  {pluralize(locale, availableQuestions.length, {
                    ru: ["вопрос", "вопроса", "вопросов"],
                    en: ["question", "questions"],
                  })}
                  {t(". Чем меньше грейдов выбрано, тем короче диагностика.")}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={start}
                  disabled={availableQuestions.length === 0}
                >
                  {latest ? t("Пройти диагностику заново") : t("Начать диагностику")}
                  <ArrowRight size={17} />
                </button>
                <Link href="/" className="btn btn-ghost">
                  {t("На главную")}
                </Link>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-4">
            {latest && latest !== undefined && typeof latest === "object" && (
              <PreviousResult assessment={latest} />
            )}
            {latest === null && (
              <section className="card-flat p-5 sm:p-6">
                <p className="kicker mb-2">{t("Что вы получите")}</p>
                <ul className="space-y-3">
                  {[
                    { label: t("Сильные треки"), text: t("Темы, где результат 80% и выше — их достаточно поддерживать повторениями."), color: "var(--good)" },
                    { label: t("Зоны роста"), text: t("50–79% — стоит освежить теорию и решить пару задач."), color: "var(--warn)" },
                    { label: t("Пробелы"), text: t("Ниже 50% — начинать с базы этого трека."), color: "var(--bad)" },
                  ].map((item) => (
                    <li key={item.label} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <div>
                        <p className="text-sm font-semibold">{item.label}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="card-flat p-5 sm:p-6">
              <p className="kicker mb-2">{t("Совет")}</p>
              <p className="text-sm leading-relaxed text-muted">
                {t("Отвечайте честно и не подглядывайте: цель — не набрать максимум, а получить точную карту. Если сомневаетесь между двумя вариантами, выберите тот, который кажется вам ближе, — это тоже сигнал пробела.")}
              </p>
            </section>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "session" && current) {
    const view = localizeDiagnostic(current, locale);
    const isChecked = checked;
    const isUnknown = checked && unknown;
    const isCorrect = checked && selected !== null && selected === current.correctOption;
    const isLast = currentIndex + 1 >= sessionQuestions.length;
    const progressPct = ((currentIndex + (isChecked ? 1 : 0)) / sessionQuestions.length) * 100;

    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t("Прервать диагностику? Ответы этой попытки не сохранятся."))) {
                setPhase("landing");
              }
            }}
            className="btn btn-ghost btn-sm !px-2"
          >
            {t("Выйти")}
          </button>
          <div className="flex flex-1 items-center gap-3 sm:max-w-md">
            <ProgressBar value={progressPct} className="flex-1" />
            <span className="shrink-0 font-mono text-xs text-muted">
              {currentIndex + 1} / {sessionQuestions.length}
            </span>
          </div>
        </div>

        <article className="card p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <TrackBadge track={current.track} />
            <LevelBadge level={current.level} />
            <span className="ml-auto text-[11px] text-faint">{current.topic}</span>
          </div>

          <h1 className="display mt-4 text-[23px] font-bold leading-[1.25] sm:text-[28px]">
            {view.question}
          </h1>

          {current.code && (
            <pre className="thin-scroll mt-4 overflow-x-auto rounded-2xl border border-line bg-[var(--code-bg)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--code-fg)]">
              <code>{current.code}</code>
            </pre>
          )}

          <div className="mt-5">
            <QuizOptions
              key={current.id}
              options={view.options}
              correctOption={current.correctOption}
              value={selected}
              onChange={(index) => {
                if (!checked) setSelected(index);
              }}
              reveal={checked}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted" aria-live="polite">
            {checked
              ? isUnknown
                ? t("Отмечено «Не знаю». Правильный вариант подсвечен — запомните объяснение.")
                : t("Запомните объяснение — этот вопрос может встретиться в повторении.")
              : selected === null
                ? t("Выберите один вариант и нажмите «Проверить ответ» — или нажмите «Не знаю».")
                : t("Ответ выбран. Пока ничего не проверено — нажмите «Проверить ответ».")}
          </p>

          {checked && (
            <div
              className={clsx(
                "mt-4 rounded-xl border px-4 py-3.5",
                isUnknown
                  ? "border-line bg-surface-2/60"
                  : isCorrect
                    ? "border-good/25 bg-good-soft/55"
                    : "border-warn/25 bg-warn-soft/55",
              )}
            >
              <p
                className={clsx(
                  "mb-1 flex items-center gap-1.5 text-sm font-bold",
                  isUnknown ? "text-muted" : isCorrect ? "text-good" : "text-warn",
                )}
              >
                {isUnknown ? (
                  <CircleHelp size={16} />
                ) : isCorrect ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <CircleAlert size={16} />
                )}
                {isUnknown ? t("Не знаю") : isCorrect ? t("Верно") : t("Неверно")}
              </p>
              <p className="text-sm leading-relaxed text-muted">{view.explanation}</p>
            </div>
          )}

          <div className="mt-2 flex flex-col-reverse items-stretch gap-2 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              {checked
                ? ""
                : selected === null
                  ? t("Сначала выберите вариант или нажмите «Не знаю».")
                  : t("Проверка запустится только по кнопке.")}
            </p>
            <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
              {!checked && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSelected(null);
                    setUnknown(true);
                    setChecked(true);
                  }}
                  className="btn btn-secondary btn-lg"
                >
                  <CircleHelp size={16} /> {t("Не знаю")}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!checked) {
                    setUnknown(false);
                    setChecked(true);
                  } else {
                    void next();
                  }
                }}
                disabled={(!checked && selected === null) || saving}
                className="btn btn-primary btn-lg shrink-0"
              >
                {!checked ? (
                  <>
                    {t("Проверить ответ")} <Check size={16} strokeWidth={2.6} />
                  </>
                ) : (
                  <>
                    {saving ? t("Сохраняем…") : isLast ? t("Показать результат") : t("Следующий вопрос")}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </article>
      </div>
    );
  }

  if (phase === "result" && finished) {
    return <ResultScreen assessment={finished} onRetry={start} />;
  }

  return null;
}

function PreviousResult({ assessment }: { assessment: AssessmentRecord }) {
  const { locale, t } = useI18n();
  const pct = assessment.total > 0 ? Math.round((assessment.score / assessment.total) * 100) : 0;
  const gaps = Object.entries(assessment.byTrack)
    .map(([track, stats]) => ({ track, pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0 }))
    .filter((row) => row.pct < 80)
    .sort((a, b) => a.pct - b.pct);

  return (
    <section className="card-flat p-5 sm:p-6">
      <p className="kicker mb-1">{t("Прошлая попытка")}</p>
      <div className="flex items-end gap-4">
        <p className="display text-5xl font-bold leading-none">{pct}%</p>
        <p className="pb-1 text-sm text-muted">
          {t("{correct} из {total} верно", { correct: assessment.score, total: assessment.total })}
        </p>
      </div>
      <p className="mt-2 text-xs text-faint">
        {new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(
          new Date(assessment.finishedAt),
        )}
      </p>
      {gaps.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted">{t("Где есть пробелы")}</p>
          <div className="flex flex-wrap gap-1.5">
            {gaps.slice(0, 5).map((gap) => (
              <span key={gap.track} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium">
                <TrackDot track={gap.track as TrackId} />
                {t(getTrack(gap.track)?.navTitle ?? gap.track)} · {gap.pct}%
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">{t("Во всех треках не меньше 80% — сильная база.")}</p>
      )}
      <Link href="/progress/#diagnostics" className="btn btn-secondary btn-sm mt-4 w-full">
        {t("Подробнее в прогрессе")} <ArrowRight size={14} />
      </Link>
    </section>
  );
}

function ResultScreen({
  assessment,
  onRetry,
}: {
  assessment: AssessmentRecord;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  const pct = assessment.total > 0 ? Math.round((assessment.score / assessment.total) * 100) : 0;
  const rows = useMemo(
    () =>
      Object.entries(assessment.byTrack)
        .map(([track, stats]) => ({
          track,
          ...stats,
          pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
        }))
        .sort((a, b) => a.pct - b.pct),
    [assessment.byTrack],
  );
  const gaps = rows.filter((row) => row.pct < 80);
  const weakest = gaps[0];
  const strong = rows.filter((row) => row.pct >= 80);
  const minutes = Math.max(1, Math.round((assessment.finishedAt - assessment.startedAt) / 60000));

  return (
    <div className="mx-auto max-w-4xl">
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full opacity-45"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 68%)" }}
        />
        <div className="relative">
          <p className="kicker mb-2">{t("Диагностика завершена · {minutes} мин", { minutes })}</p>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <h1 className="display text-6xl font-bold leading-none sm:text-7xl">{pct}%</h1>
            <div className="pb-1">
              <p className="text-lg font-semibold">
                {t("{correct} из {total} верно", { correct: assessment.score, total: assessment.total })}
              </p>
              <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted">
                {gaps.length === 0
                  ? t("Все треки не ниже 80%. Отличная база — переходите к Senior-вопросам, практике кода и system design.")
                  : gaps.length <= 3
                    ? t("База уверенная, есть несколько точечных пробелов. Начните с них — и через пару недель картина станет ровной.")
                    : t("Есть заметные пробелы, и это нормальная стартовая точка. Начните с 2–3 самых слабых треков, а остальные поддерживайте повторениями.")}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-[1.25fr_1fr]">
            <section>
              <h2 className="kicker mb-3">{t("Результат по трекам")}</h2>
              <div className="space-y-3">
                {rows.map((row) => (
                  <div key={row.track}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <Link
                        href={`/catalog/?track=${row.track}`}
                        className="inline-flex items-center gap-2 font-semibold transition-colors hover:text-accent"
                      >
                        <TrackDot track={row.track as TrackId} />
                        {t(getTrack(row.track)?.navTitle ?? row.track)}
                        {row.pct < 50 ? (
                          <span className="rounded-full bg-bad-soft px-1.5 py-0.5 text-[10px] font-bold text-bad">{t("пробел")}</span>
                        ) : row.pct < 80 ? (
                          <span className="rounded-full bg-warn-soft px-1.5 py-0.5 text-[10px] font-bold text-warn">{t("подтянуть")}</span>
                        ) : (
                          <span className="rounded-full bg-good-soft px-1.5 py-0.5 text-[10px] font-bold text-good">{t("сильно")}</span>
                        )}
                      </Link>
                      <span className="shrink-0 font-mono text-[11px] text-muted">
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
            </section>

            <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-surface-2/45 p-4">
                <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                  <Sparkles size={15} className="text-accent" /> {t("План на ближайшие дни")}
                </h2>
                {gaps.length > 0 ? (
                  <ol className="space-y-2.5">
                    {gaps.slice(0, 4).map((gap, index) => (
                      <li key={gap.track} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-fg">
                          {index + 1}
                        </span>
                        <span>
                          <Link href={`/review/?mode=new&track=${gap.track}`} className="font-semibold underline-offset-2 hover:text-accent hover:underline">
                            {t(getTrack(gap.track)?.navTitle ?? gap.track)}
                          </Link>
                          <span className="block text-xs leading-relaxed text-muted">
                            {gap.pct < 50
                              ? t("Начните с новых вопросов трека, затем закрепите повторением.")
                              : t("Освежите теорию и проверьте себя в повторении.")}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm leading-relaxed text-muted">
                    {t("Пробелов нет. Возьмите mock-интервью на 20 вопросов или практическую задачу повышенной сложности.")}
                  </p>
                )}
                {strong.length > 0 && (
                  <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                    {t("Сильные стороны:")}{" "}
                    <span className="font-medium text-fg">
                      {strong.map((row) => t(getTrack(row.track)?.navTitle ?? row.track)).join(", ")}
                    </span>
                    {t(". Поддерживайте их редкими повторениями.")}
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-surface-2/45 p-4">
                <h2 className="mb-2 text-sm font-bold">{t("Что дальше")}</h2>
                <div className="grid gap-2">
                  {weakest && (
                    <Link href={`/review/?mode=new&track=${weakest.track}`} className="btn btn-primary btn-sm w-full">
                      <BookOpen size={14} /> {t("Начать с «{track}»", { track: t(getTrack(weakest.track)?.navTitle ?? weakest.track) })}
                    </Link>
                  )}
                  <Link href="/mock/" className="btn btn-secondary btn-sm w-full">
                    {t("Пройти mock-интервью")}
                  </Link>
                  <Link href="/progress/#diagnostics" className="btn btn-secondary btn-sm w-full">
                    {t("Открыть карту в прогрессе")}
                  </Link>
                </div>
              </section>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5 border-t border-line pt-5">
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              <RotateCcw size={15} /> {t("Пройти ещё раз")}
            </button>
            <Link href="/" className="btn btn-ghost">
              {t("На главную")}
            </Link>
            <span className="ml-auto hidden items-center gap-1.5 self-center text-[11px] text-faint sm:inline-flex">
              <XCircle size={13} /> {t("Результат сохранён — его видно в разделе «Прогресс»")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
