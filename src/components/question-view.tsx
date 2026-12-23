"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  CircleAlert,
  Clock,
  ListChecks,
  MessageCircleQuestion,
} from "lucide-react";
import {
  LevelBadge,
  TrackBadge,
  TrackDot,
  TypeBadge,
} from "@/components/bits";
import { Markdown } from "@/components/markdown";
import { CheckableQuiz } from "@/components/checkable-quiz";
import { ImportantButton } from "@/components/important-button";
import { BookmarkButton, QuestionActions } from "@/components/question-actions";
import { useI18n } from "@/components/i18n-provider";
import type { Question } from "@/lib/content-schema";
import { localizeQuestion } from "@/lib/content-i18n";
import { pluralize } from "@/lib/i18n";
import { getTrack } from "@/lib/tracks";

type QuestionViewProps = {
  question: Question;
  previous?: Question;
  next?: Question;
  related: Question[];
  trackCount: number;
};

export function QuestionView({
  question,
  previous,
  next,
  related,
  trackCount,
}: QuestionViewProps) {
  const { locale, t } = useI18n();

  const localizedQuestion = localizeQuestion(question, locale);
  const localizedPrevious = previous ? localizeQuestion(previous, locale) : undefined;
  const localizedNext = next ? localizeQuestion(next, locale) : undefined;
  const localizedRelated = related.map((item) => localizeQuestion(item, locale));
  const track = getTrack(localizedQuestion.track);
  const trackQuestionsWord = pluralize(locale, trackCount, {
    ru: ["вопрос", "вопроса", "вопросов"],
    en: ["question", "questions"],
  });

  const hasQuiz = Boolean(
    localizedQuestion.options &&
      localizedQuestion.options.length >= 2 &&
      localizedQuestion.correctOption !== undefined,
  );

  useEffect(() => {
    document.title = localizedQuestion.question;
  }, [localizedQuestion.question]);

  return (
    <div className="mx-auto max-w-4xl">
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted" aria-label={t("Хлебные крошки")}>
        <Link href="/catalog/" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          <ArrowLeft size={13} /> {t("База вопросов")}
        </Link>
        <span className="text-faint">/</span>
        <Link
          href={`/catalog/?track=${localizedQuestion.track}`}
          className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-fg"
        >
          <TrackDot track={localizedQuestion.track} />
          {track ? t(track.title) : null}
        </Link>
      </nav>

      <article>
        <div className="flex flex-wrap items-center gap-2">
          <TrackBadge track={localizedQuestion.track} />
          <LevelBadge level={localizedQuestion.level} />
          <TypeBadge type={localizedQuestion.type} />
          {localizedQuestion.mustKnow && (
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-fg">
              {t("must know")}
            </span>
          )}
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-faint">
            <Clock size={12} /> {t("актуально на {date}", { date: localizedQuestion.verifiedAt })}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <p className="kicker mb-2">{localizedQuestion.topic}</p>
            <h1 className="display text-[26px] font-bold leading-[1.18] text-fg sm:text-[34px]">
              {localizedQuestion.question}
            </h1>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <BookmarkButton id={localizedQuestion.id} />
          <ImportantButton itemKey={localizedQuestion.id} />
          {localizedQuestion.tags.map((tag) => (
            <span key={tag} className="chip !py-1 !text-[11px]">
              #{tag}
            </span>
          ))}
        </div>

        {localizedQuestion.code && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-[var(--code-bg)] text-[var(--code-fg)]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-[11px] font-medium text-white/45">
              <span>{t("Код к вопросу")}</span>
              <span className="font-mono uppercase">code</span>
            </div>
            <pre className="thin-scroll overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed sm:text-[13px]">
              <code>{localizedQuestion.code}</code>
            </pre>
          </div>
        )}

        {hasQuiz && localizedQuestion.options && localizedQuestion.correctOption !== undefined && (
          <div className="mt-5">
            <p className="mb-2.5 text-sm font-semibold text-fg">
              {localizedQuestion.type === "english"
                ? t("Выберите правильный вариант")
                : localizedQuestion.type === "quiz"
                  ? t("Выберите ответ")
                  : t("Что выведет код?")}
            </p>
            <CheckableQuiz options={localizedQuestion.options} correctOption={localizedQuestion.correctOption} />
          </div>
        )}

        {/* Answer reveal */}
        <details className="reveal group mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)]">
          <summary className="flex cursor-pointer items-center gap-3 px-5 py-5 transition-colors hover:bg-surface-2 sm:px-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg">
              <BookOpen size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-fg">{t("Эталонный ответ")}</span>
              <span className="mt-0.5 block text-xs text-muted">
                {t("Сначала попробуйте ответить вслух, затем сверьтесь с разбором")}
              </span>
            </span>
            <ChevronDown size={18} className="reveal-chevron shrink-0 text-faint" />
          </summary>

          <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
            <section>
              <h2 className="kicker mb-2">{t("Коротко")}</h2>
              <p className="rounded-xl border border-accent/20 bg-accent-soft/60 px-4 py-3.5 text-[15px] font-medium leading-relaxed text-fg">
                {localizedQuestion.shortAnswer}
              </p>
            </section>

            <section className="mt-6">
              <h2 className="kicker mb-3">{t("Подробно")}</h2>
              <Markdown>{localizedQuestion.answer}</Markdown>
            </section>

            {localizedQuestion.rubric && localizedQuestion.rubric.length > 0 && (
              <section className="mt-6">
                <h2 className="kicker mb-3 flex items-center gap-1.5">
                  <ListChecks size={14} /> {t("Что хочет услышать интервьюер")}
                </h2>
                <ul className="space-y-2">
                  {localizedQuestion.rubric.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-6">
              <h2 className="kicker mb-3 flex items-center gap-1.5">
                <CircleAlert size={14} /> {t("Частые ошибки и пробелы в ответе")}
              </h2>
              <ul className="space-y-2.5">
                {localizedQuestion.pitfalls.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-bad/15 bg-bad-soft/45 px-3.5 py-3 text-sm leading-relaxed"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-6">
              <h2 className="kicker mb-3 flex items-center gap-1.5">
                <MessageCircleQuestion size={14} /> {t("Follow-up вопросы")}
              </h2>
              <div className="space-y-2.5">
                {localizedQuestion.followUps.map((item) => (
                  <details key={item.q} className="rounded-xl border border-line bg-surface-2/50 px-4 py-3">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-fg">
                      {item.q}
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="mt-6 border-t border-line pt-4">
              <h2 className="kicker mb-2">{t("Источники")}</h2>
              <ul className="space-y-1.5">
                {localizedQuestion.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1.5 text-sm text-muted underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent"
                    >
                      <span>{source.title}</span>
                      <span aria-hidden className="text-faint">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </details>

        <div className="mt-4">
          <QuestionActions id={localizedQuestion.id} track={localizedQuestion.track} />
        </div>
      </article>

      {/* Prev / next */}
      {(localizedPrevious || localizedNext) && (
        <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label={t("Соседние вопросы трека")}>
          {localizedPrevious ? (
            <Link href={`/questions/${localizedPrevious.id}/`} className="card-flat group p-4 transition-colors hover:border-line-strong">
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                <ArrowLeft size={13} /> {t("Предыдущий вопрос")}
              </span>
              <span className="line-clamp-2 text-sm font-semibold leading-snug text-fg group-hover:text-accent">
                {localizedPrevious.question}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {localizedNext && (
            <Link href={`/questions/${localizedNext.id}/`} className="card-flat group p-4 text-right transition-colors hover:border-line-strong sm:col-start-2">
              <span className="mb-1.5 flex items-center justify-end gap-1.5 text-[11px] font-semibold text-muted">
                {t("Следующий вопрос")} <ArrowRight size={13} />
              </span>
              <span className="line-clamp-2 text-sm font-semibold leading-snug text-fg group-hover:text-accent">
                {localizedNext.question}
              </span>
            </Link>
          )}
        </nav>
      )}

      {/* Related */}
      {localizedRelated.length > 0 && (
        <section className="mt-9">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="display text-xl font-bold">{t("Похожие вопросы")}</h2>
            <Link href={`/catalog/?track=${localizedQuestion.track}`} className="text-xs font-semibold text-muted hover:text-fg">
              {t("Все {count} {word} трека →", { count: trackCount, word: trackQuestionsWord })}
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {localizedRelated.map((item) => (
              <Link
                key={item.id}
                href={`/questions/${item.id}/`}
                className="card-flat group flex flex-col p-4 transition-colors hover:border-line-strong"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                    <TrackDot track={item.track} />
                    {t(getTrack(item.track)?.navTitle ?? item.track)}
                  </span>
                  <LevelBadge level={item.level} />
                </div>
                <p className="line-clamp-3 text-sm font-semibold leading-snug text-fg group-hover:text-accent">
                  {item.question}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
