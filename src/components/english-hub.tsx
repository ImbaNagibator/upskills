"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Languages,
  MessageSquareQuote,
  Sparkles,
  Volume2,
} from "lucide-react";
import { LevelBadge, PageHeader, pluralRu } from "@/components/bits";
import { getDb } from "@/lib/db";
import type { QuestionMeta } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type SampleWord = {
  term: string;
  translation: string;
  partOfSpeech: string;
  level: string;
};

type EnglishHubProps = {
  grammarQuestions: QuestionMeta[];
  vocabCount: number;
  phraseCount: number;
  sampleWords: SampleWord[];
};

export function EnglishHub({ grammarQuestions, vocabCount, phraseCount, sampleWords }: EnglishHubProps) {
  const now = useNow();
  const englishProgress = useLiveQuery(() => getDb().englishProgress.toArray(), [], undefined);
  const allProgress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);

  const vocabProgress = (englishProgress ?? []).filter((item) => item.deck === "vocab");
  const phraseProgress = (englishProgress ?? []).filter((item) => item.deck === "phrase");
  const dueVocab = now ? vocabProgress.filter((item) => item.dueAt <= now).length : 0;
  const duePhrases = now ? phraseProgress.filter((item) => item.dueAt <= now).length : 0;
  const masteredVocab = vocabProgress.filter((item) => item.status === "mastered").length;
  const masteredPhrases = phraseProgress.filter((item) => item.status === "mastered").length;
  const grammarProgress = (allProgress ?? []).filter((item) => item.track === "english");
  const grammarSeen = grammarProgress.length;
  const grammarMastered = grammarProgress.filter((item) => item.status === "mastered").length;
  const dueGrammar = now ? grammarProgress.filter((item) => item.dueAt <= now).length : 0;
  const mustKnow = grammarQuestions.filter((item) => item.mustKnow).slice(0, 4);

  return (
    <div>
      <PageHeader
        kicker="English for IT"
        title="Английский для разработчика"
        description="Не общий курс, а тот английский, который нужен на техническом собеседовании и в ежедневной работе: объяснить решение, уточнить вопрос, описать баг, обсудить trade-offs и поддержать small talk."
      />

      {/* Summary */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Слов в базе</p>
          <p className="display mt-2 text-3xl font-bold">{vocabCount}</p>
          <p className="mt-1 text-[11px] text-muted">
            начато {vocabProgress.length} · освоено {masteredVocab}
            {dueVocab > 0 ? ` · к повтору ${dueVocab}` : ""}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Фраз для работы</p>
          <p className="display mt-2 text-3xl font-bold">{phraseCount}</p>
          <p className="mt-1 text-[11px] text-muted">
            начато {phraseProgress.length} · освоено {masteredPhrases}
            {duePhrases > 0 ? ` · к повтору ${duePhrases}` : ""}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Грамматика и употребление</p>
          <p className="display mt-2 text-3xl font-bold">{grammarQuestions.length}</p>
          <p className="mt-1 text-[11px] text-muted">
            начато {grammarSeen} · освоено {grammarMastered}
            {dueGrammar > 0 ? ` · к повтору ${dueGrammar}` : ""}
          </p>
        </div>
        <div className="rounded-2xl border border-accent/25 bg-accent-soft/65 p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted">Режим практики</p>
          <p className="display mt-2 text-2xl font-bold leading-tight">Карточки + озвучка</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Озвучка работает через голоса браузера — скачайте английский голос в системе для лучшего качества.
          </p>
        </div>
      </section>

      {/* Trainers */}
      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card relative flex flex-col overflow-hidden p-5 sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full opacity-45"
            style={{ background: "radial-gradient(circle, #a98cf0, transparent 68%)" }}
          />
          <div className="relative flex-1">
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{ color: "#8a6de0", backgroundColor: "color-mix(in srgb, #a98cf0 14%, transparent)" }}
              >
                <BookOpen size={13} /> IT-лексика
              </span>
              {dueVocab > 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-fg">
                  к повтору: {dueVocab}
                </span>
              )}
            </div>
            <h2 className="display mt-4 text-2xl font-bold">Слова, которые реально звучат на интервью</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {vocabCount} терминов по категориям: архитектура и код, баги и отладка, производительность, деплой,
              базы данных, командные процессы. С определением, примером из работы и переводом.
            </p>
          </div>
          <div className="relative mt-5 flex flex-wrap gap-2">
            <Link href="/english/train/?deck=vocab" className="btn btn-primary">
              <Sparkles size={15} /> Тренировать слова
            </Link>
            {vocabProgress.length > 0 && (
              <span className="self-center text-xs text-muted">
                {vocabProgress.length} из {vocabCount} начато
              </span>
            )}
          </div>
          <div className="relative mt-5 rounded-xl border border-line bg-surface-2/50 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-muted">
              <span>Например</span>
              <span className="inline-flex items-center gap-1">
                <Volume2 size={12} /> озвучка в тренировке
              </span>
            </div>
            <ul className="space-y-1.5">
              {sampleWords.slice(0, 4).map((word) => (
                <li key={word.term} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">{word.term}</span>
                  <span className="truncate text-right text-xs text-muted">{word.translation}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card relative flex flex-col overflow-hidden p-5 sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full opacity-45"
            style={{ background: "radial-gradient(circle, #2fb7a5, transparent 68%)" }}
          />
          <div className="relative flex-1">
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{ color: "#1f8f80", backgroundColor: "color-mix(in srgb, #2fb7a5 14%, transparent)" }}
              >
                <MessageSquareQuote size={13} /> Фразы для интервью
              </span>
              {duePhrases > 0 && (
                <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-fg">
                  к повтору: {duePhrases}
                </span>
              )}
            </div>
            <h2 className="display mt-4 text-2xl font-bold">Что сказать, когда не хватает слов</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {phraseCount} готовых фраз для шести ситуаций: самопрезентация и ответы на вопросы, уточнение,
              объяснение решения, дейлик, code review и small talk. С контекстом и примером употребления.
            </p>
          </div>
          <div className="relative mt-5 flex flex-wrap gap-2">
            <Link href="/english/train/?deck=phrase" className="btn btn-primary">
              <Sparkles size={15} /> Тренировать фразы
            </Link>
            {phraseProgress.length > 0 && (
              <span className="self-center text-xs text-muted">
                {phraseProgress.length} из {phraseCount} начато
              </span>
            )}
          </div>
          <div className="relative mt-5 rounded-xl border border-line bg-surface-2/50 p-3">
            <ul className="space-y-1.5 text-sm">
              {[
                ["Could you clarify what you mean by…?", "Уточнить вопрос"],
                ["Let me think for a second.", "Взять паузу перед ответом"],
                ["That's a trade-off between…", "Объяснить компромисс"],
                ["I'm blocked on…", "Рассказать о блокере на дейлике"],
              ].map(([phrase, note]) => (
                <li key={phrase} className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{phrase}</span>
                  <span className="hidden shrink-0 text-right text-[11px] text-muted sm:block">{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Grammar */}
      <section className="card-flat mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="kicker mb-1">Грамматика и употребление</p>
            <h2 className="display text-2xl font-bold">Английский в вопросах и ситуациях</h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
              {grammarQuestions.length} вопросов с вариантами ответа и разбором: времена для описания опыта, вежливые
              просьбы, условные предложения, артикли, фразовые глаголы и типичные ошибки русскоязычных. Отвечайте на
              странице вопроса и оценивайте себя — вопросы попадают в общее повторение.
            </p>
          </div>
          <Link href="/catalog/?track=english" className="btn btn-secondary btn-sm shrink-0">
            Все {grammarQuestions.length} вопросов <ArrowRight size={14} />
          </Link>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {(mustKnow.length > 0 ? mustKnow : grammarQuestions.slice(0, 4)).map((question) => (
            <Link
              key={question.id}
              href={`/questions/${question.id}/`}
              className="group flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-[11px] font-extrabold text-muted">
                EN
              </span>
              <span className="min-w-0 flex-1">
                <span className="mb-1 flex items-center gap-2 text-[11px] text-muted">
                  <span className="font-semibold text-fg">{question.topic}</span>
                  <LevelBadge level={question.level} />
                </span>
                <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-accent">
                  {question.question}
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Headphones size={14} className="text-accent" /> Слушайте фразы и повторяйте вслух
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-good" /> 10–15 минут в день дают больше, чем час раз в неделю
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Languages size={14} className="text-info" /> {pluralRu(grammarQuestions.length, ["вопрос", "вопроса", "вопросов"])} уже доступно
          </span>
        </div>
      </section>
    </div>
  );
}
