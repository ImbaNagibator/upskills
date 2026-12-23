import type {
  DiagnosticQuestion,
  Pattern,
  PhraseEntry,
  Question,
  Task,
  VocabEntry,
} from "./content-schema";
import type { Locale } from "./i18n";
import type { QuestionMeta } from "./types";

/** Возвращает вопрос с английским текстом, если перевод есть; иначе — исходный русский. */
export function localizeQuestion(question: Question, locale: Locale): Question {
  if (locale !== "en" || !question.en) return question;
  const { en } = question;
  return {
    ...question,
    question: en.question,
    shortAnswer: en.shortAnswer,
    answer: en.answer,
    pitfalls: en.pitfalls,
    followUps: en.followUps,
    options: en.options ?? question.options,
    rubric: en.rubric ?? question.rubric,
    topic: en.topic ?? question.topic,
    tags: en.tags ?? question.tags,
  };
}

export function localizeMeta(meta: QuestionMeta, locale: Locale): QuestionMeta {
  if (locale !== "en") return meta;
  return {
    ...meta,
    question: meta.questionEn ?? meta.question,
    topic: meta.topicEn ?? meta.topic,
  };
}

export function localizeTask(task: Task, locale: Locale): Task {
  if (locale !== "en" || !task.en) return task;
  const { en } = task;
  return {
    ...task,
    title: en.title,
    summary: en.summary,
    statement: en.statement,
    explanation: en.explanation,
    hints: en.hints,
    checklist: en.checklist ?? task.checklist,
  };
}

export function localizePattern(pattern: Pattern, locale: Locale): Pattern {
  if (locale !== "en" || !pattern.en) return pattern;
  const { en } = pattern;
  return {
    ...pattern,
    essence: en.essence,
    problem: en.problem,
    whenToUse: en.whenToUse,
    whenNotToUse: en.whenNotToUse,
  };
}

export function localizeDiagnostic(question: DiagnosticQuestion, locale: Locale): DiagnosticQuestion {
  if (locale !== "en" || !question.en) return question;
  const { en } = question;
  return {
    ...question,
    question: en.question,
    options: en.options,
    explanation: en.explanation,
  };
}

export function localizePhrase(phrase: PhraseEntry, locale: Locale): PhraseEntry {
  if (locale !== "en" || !phrase.en) return phrase;
  return { ...phrase, context: phrase.en.context };
}

/** В английском режиме English for IT показывается как monolingual-тренажёр. */
export function localizeVocab(entry: VocabEntry, locale: Locale): VocabEntry {
  if (locale !== "en") return entry;
  return {
    ...entry,
    translation: entry.definition,
    exampleTranslation: entry.example,
  };
}

export function translationCoverage(questions: Question[]): {
  translated: number;
  total: number;
  missing: string[];
} {
  const missing = questions.filter((question) => !question.en).map((question) => question.id);
  return { translated: questions.length - missing.length, total: questions.length, missing };
}
