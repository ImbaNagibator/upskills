import fs from "node:fs";
import path from "node:path";
import {
  diagnosticQuestionSchema,
  patternSchema,
  phraseEntrySchema,
  questionSchema,
  taskSchema,
  vocabEntrySchema,
  type Pattern,
  type PhraseEntry,
  type Question,
  type Task,
  type VocabEntry,
} from "./content-schema";
import type { DiagnosticQuestion } from "./content-schema";
import type { QuestionMeta } from "./types";
import { TRACKS } from "./tracks";

const CONTENT_DIR = path.join(process.cwd(), "content");

function readJsonFile<T = unknown>(relativePath: string): T {
  const fullPath = path.join(CONTENT_DIR, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
}

let questionsCache: Question[] | null = null;
let tasksCache: Task[] | null = null;
let patternsCache: Pattern[] | null = null;
let diagnosticCache: DiagnosticQuestion[] | null = null;
let vocabularyCache: VocabEntry[] | null = null;
let phrasesCache: PhraseEntry[] | null = null;

export function getAllQuestions(): Question[] {
  if (questionsCache) return questionsCache;
  const dir = path.join(CONTENT_DIR, "questions");
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const trackOrder = new Map(TRACKS.map((track) => [track.id, track.order]));
  const collected: Question[] = [];
  for (const file of files) {
    const raw = readJsonFile<unknown[]>(`questions/${file}`);
    const parsed = questionSchema.array().parse(raw) as unknown as Question[];
    collected.push(...parsed);
  }

  questionsCache = collected
    .map((question, index) => ({ question, index }))
    .sort((a, b) => {
      const trackDiff =
        (trackOrder.get(a.question.track) ?? 999) - (trackOrder.get(b.question.track) ?? 999);
      return trackDiff !== 0 ? trackDiff : a.index - b.index;
    })
    .map(({ question }) => question);
  return questionsCache;
}

export function getQuestionById(id: string): Question | undefined {
  return getAllQuestions().find((question) => question.id === id);
}

export function toQuestionMeta(question: Question): QuestionMeta {
  return {
    id: question.id,
    track: question.track,
    topic: question.topic,
    level: question.level,
    type: question.type,
    mustKnow: question.mustKnow,
    question: question.question,
    tags: question.tags,
  };
}

export function getAllQuestionMetas(): QuestionMeta[] {
  return getAllQuestions().map(toQuestionMeta);
}

export function getAllTasks(): Task[] {
  if (tasksCache) return tasksCache;
  const dir = path.join(CONTENT_DIR, "tasks");
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((file) => file.endsWith(".json")).sort()
    : [];
  const kindOrder: Record<string, number> = {
    js: 0,
    browser: 1,
    react: 2,
    html: 3,
    sql: 4,
    manual: 5,
  };
  tasksCache = files
    .flatMap((file) => taskSchema.array().parse(readJsonFile<unknown[]>(`tasks/${file}`)))
    .sort((a, b) => (kindOrder[a.kind] ?? 9) - (kindOrder[b.kind] ?? 9) || a.slug.localeCompare(b.slug));
  return tasksCache;
}

export function getTaskBySlug(slug: string): Task | undefined {
  return getAllTasks().find((task) => task.slug === slug);
}

export function getAllPatterns(): Pattern[] {
  if (patternsCache) return patternsCache;
  const raw = readJsonFile<unknown[]>("patterns.json");
  patternsCache = patternSchema.array().parse(raw);
  return patternsCache;
}

export function getDiagnosticQuestions(): DiagnosticQuestion[] {
  if (diagnosticCache) return diagnosticCache;
  const raw = readJsonFile<unknown[]>("diagnostic.json");
  diagnosticCache = diagnosticQuestionSchema.array().parse(raw) as unknown as DiagnosticQuestion[];
  return diagnosticCache;
}

export function getVocabulary(): VocabEntry[] {
  if (vocabularyCache) return vocabularyCache;
  vocabularyCache = vocabEntrySchema.array().parse(readJsonFile<unknown[]>("english/vocabulary.json"));
  return vocabularyCache;
}

export function getPhrases(): PhraseEntry[] {
  if (phrasesCache) return phrasesCache;
  phrasesCache = phraseEntrySchema.array().parse(readJsonFile<unknown[]>("english/phrases.json"));
  return phrasesCache;
}

export function getContentStats() {
  const questions = getAllQuestions();
  const byTrack = TRACKS.map((track) => ({
    id: track.id,
    count: questions.filter((question) => question.track === track.id).length,
  }));
  return {
    questions: questions.length,
    tasks: getAllTasks().length,
    patterns: getAllPatterns().length,
    vocabulary: getVocabulary().length,
    phrases: getPhrases().length,
    diagnostic: getDiagnosticQuestions().length,
    byTrack,
  };
}
