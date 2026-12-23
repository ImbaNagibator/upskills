import assert from "node:assert/strict";
import {
  hasTranslation,
  normalizeLocale,
  pluralize,
  translate,
} from "../src/lib/i18n";
import {
  localizeDiagnostic,
  localizeMeta,
  localizePattern,
  localizePhrase,
  localizeQuestion,
  localizeTask,
  localizeVocab,
  translationCoverage,
} from "../src/lib/content-i18n";
import type {
  DiagnosticQuestion,
  Pattern,
  PhraseEntry,
  Question,
  Task,
  VocabEntry,
} from "../src/lib/content-schema";

// Базовый перевод и интерполяция.
assert.equal(translate("ru", "База вопросов"), "База вопросов");
assert.equal(translate("en", "База вопросов"), "Question bank");
assert.equal(translate("en", "Неизвестная строка"), "Неизвестная строка");
assert.equal(translate("en", "Найдено {count} вопросов", { count: 5 }), "Найдено 5 вопросов");
assert.equal(hasTranslation("ru", "любая строка"), true);
assert.equal(hasTranslation("en", "База вопросов"), true);
assert.equal(hasTranslation("en", "Неизвестная строка"), false);
assert.equal(normalizeLocale("en"), "en");
assert.equal(normalizeLocale("de"), "ru");
assert.equal(normalizeLocale(undefined), "ru");

// Формы множественного числа.
assert.equal(pluralize("ru", 1, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "вопрос");
assert.equal(pluralize("ru", 2, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "вопроса");
assert.equal(pluralize("ru", 5, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "вопросов");
assert.equal(pluralize("ru", 11, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "вопросов");
assert.equal(pluralize("ru", 22, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "вопроса");
assert.equal(pluralize("en", 1, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "question");
assert.equal(pluralize("en", 3, { ru: ["вопрос", "вопроса", "вопросов"], en: ["question", "questions"] }), "questions");

const ruQuestion = {
  id: "js-test",
  track: "javascript",
  topic: "Область видимости",
  section: "js-scope-closures",
  topics: ["javascript-core"],
  level: "middle",
  type: "theory",
  mustKnow: true,
  question: "Что такое замыкание?",
  shortAnswer: "Функция, сохраняющая доступ к внешнему лексическому окружению.",
  answer: "Подробный ответ про замыкания, который достаточной длины для схемы и теста.",
  pitfalls: ["Замыкание — это не просто вложенная функция."],
  followUps: [{ q: "Где применяются замыкания?", a: "В модулях, фабриках, хуках React." }],
  tags: ["замыкания"],
  sources: [{ title: "MDN", url: "https://developer.mozilla.org/" }],
  verifiedAt: "2026-12",
} as unknown as Question;

// Без перевода возвращается исходник.
assert.equal(localizeQuestion(ruQuestion, "ru"), ruQuestion);
assert.equal(localizeQuestion(ruQuestion, "en"), ruQuestion);

const enQuestion: Question = {
  ...ruQuestion,
  en: {
    question: "What is a closure?",
    shortAnswer: "A function that keeps access to its outer lexical environment.",
    answer: "A detailed explanation of closures that is long enough for the schema and tests.",
    topic: "Scope",
    pitfalls: ["A closure is not just a nested function."],
    followUps: [{ q: "Where are closures used?", a: "In modules, factories, and React hooks." }],
    tags: ["closures"],
  },
};

const localized = localizeQuestion(enQuestion, "en");
assert.equal(localized.question, "What is a closure?");
assert.equal(localized.topic, "Scope");
assert.equal(localized.tags[0], "closures");
assert.equal(localized.answer, enQuestion.en!.answer);
assert.equal(localizeQuestion(enQuestion, "ru").question, ruQuestion.question);

const coverage = translationCoverage([ruQuestion, enQuestion]);
assert.equal(coverage.total, 2);
assert.equal(coverage.translated, 1);
assert.deepEqual(coverage.missing, ["js-test"]);

const meta = {
  id: "js-test",
  track: "javascript" as const,
  topic: "Область видимости",
  topicEn: "Scope",
  section: "js-scope-closures",
  topics: ["javascript-core"],
  level: "middle" as const,
  type: "theory" as const,
  mustKnow: true,
  question: "Что такое замыкание?",
  questionEn: "What is a closure?",
  tags: ["замыкания"],
};
assert.equal(localizeMeta(meta, "en").question, "What is a closure?");
assert.equal(localizeMeta(meta, "en").topic, "Scope");
assert.equal(localizeMeta(meta, "ru").question, "Что такое замыкание?");

const task = {
  slug: "test-task",
  title: "Задача",
  kind: "js",
  level: "middle",
  mustKnow: true,
  topics: ["javascript-core"],
  summary: "Краткое описание задачи для теста.",
  statement: "Подробное условие задачи, которого достаточно для схемы.",
  starter: "function solve() {}",
  tests: "assert(true)",
  solution: "function solve() { return true; }",
  explanation: "Разбор решения задачи, которого достаточно для схемы.",
  hints: ["Подумайте о замыканиях."],
  estimatedMinutes: 10,
  tags: ["test"],
  verifiedAt: "2026-12",
  en: {
    title: "Task",
    summary: "A short description of the task for the test.",
    statement: "A detailed task statement that is long enough for the schema.",
    explanation: "An explanation of the solution that is long enough for the schema.",
    hints: ["Think about closures."],
  },
} as unknown as Task;
assert.equal(localizeTask(task, "en").title, "Task");
assert.equal(localizeTask(task, "en").hints[0], "Think about closures.");
assert.equal(localizeTask(task, "ru").title, "Задача");

const pattern = {
  id: "factory-method",
  name: "Factory Method",
  ru: "Фабричный метод",
  category: "creational",
  essence: "Суть паттерна, описанная достаточно подробно для схемы.",
  problem: "Проблема, которую решает паттерн, описана достаточно подробно.",
  whenToUse: ["Когда заранее неизвестен конкретный класс.", "Когда семейство объектов расширяется."],
  whenNotToUse: ["Когда объект один и его тип не меняется."],
  code: "class Factory {}",
  language: "ts",
  tags: ["patterns"],
  sources: [{ title: "Refactoring Guru", url: "https://refactoring.guru/" }],
  verifiedAt: "2026-12",
  en: {
    essence: "The essence of the pattern described in enough detail for the schema.",
    problem: "The problem that the pattern solves described in enough detail.",
    whenToUse: ["When the concrete class is not known in advance.", "When the object family grows."],
    whenNotToUse: ["When there is only one object and its type never changes."],
  },
} as unknown as Pattern;
assert.equal(localizePattern(pattern, "en").essence.startsWith("The essence"), true);
assert.equal(localizePattern(pattern, "ru").essence.startsWith("Суть"), true);

const diagnostic = {
  id: "diag-js-junior",
  track: "javascript",
  topic: "Типы",
  level: "junior",
  question: "Что вернёт typeof null?",
  options: ["object", "null", "undefined", "string"],
  correctOption: 0,
  explanation: "typeof null исторически возвращает object, это известная особенность языка.",
  verifiedAt: "2026-12",
  en: {
    question: "What does typeof null return?",
    options: ["object", "null", "undefined", "string"],
    explanation: "typeof null historically returns object, a well-known language quirk.",
  },
} as unknown as DiagnosticQuestion;
assert.equal(localizeDiagnostic(diagnostic, "en").question, "What does typeof null return?");
assert.equal(localizeDiagnostic(diagnostic, "ru").question, "Что вернёт typeof null?");

const phrase = {
  id: "nice-to-meet-you",
  phrase: "Nice to meet you — thanks for taking the time.",
  translation: "Приятно познакомиться — спасибо, что нашли время.",
  category: "interview",
  context: "Тёплое приветствие в начале собеседования.",
  example: "Nice to meet you — thanks for taking the time.",
  exampleTranslation: "Приятно познакомиться — спасибо, что нашли время.",
  level: "A2",
  en: { context: "A warm greeting at the start of an interview." },
} as unknown as PhraseEntry;
assert.equal(localizePhrase(phrase, "en").context, "A warm greeting at the start of an interview.");
assert.equal(localizePhrase(phrase, "ru").context, "Тёплое приветствие в начале собеседования.");

const vocab = {
  id: "resume",
  term: "resume",
  translation: "резюме",
  partOfSpeech: "noun",
  definition: "A document that lists your work experience.",
  example: "I updated my resume.",
  exampleTranslation: "Я обновил резюме.",
  category: "Interview & career",
  level: "A2",
  tags: ["job-search"],
} as unknown as VocabEntry;
const enVocab = localizeVocab(vocab, "en");
assert.equal(enVocab.translation, vocab.definition);
assert.equal(enVocab.exampleTranslation, vocab.example);
assert.equal(localizeVocab(vocab, "ru").translation, "резюме");

console.log("i18n tests passed");
