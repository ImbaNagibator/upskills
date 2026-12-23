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
} from "../src/lib/content-schema";
import type { DiagnosticQuestion } from "../src/lib/content-schema";
import { TRACKS } from "../src/lib/tracks";

export const ROOT = process.cwd();
export const CONTENT_DIR = path.join(ROOT, "content");
export const PUBLIC_DATA_DIR = path.join(ROOT, "public", "data");

export type Collected<T> = {
  items: T[];
  issues: string[];
  byFile: Map<string, T[]>;
};

function readJson(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function formatIssues(file: string, error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  return error.issues.slice(0, 8).map((issue) => {
    const where = issue.path.map(String).join(".") || "(root)";
    return `${file}: ${where} — ${issue.message}`;
  });
}

function walkJsonFiles(dir: string, prefix = ""): string[] {
  if (!fs.existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...walkJsonFiles(path.join(dir, entry.name), relative));
    else if (entry.isFile() && entry.name.endsWith(".json")) files.push(relative);
  }
  return files;
}

export function collectQuestions(): Collected<Question> {
  const dir = path.join(CONTENT_DIR, "questions");
  const files = walkJsonFiles(dir);
  const items: Question[] = [];
  const issues: string[] = [];
  const byFile = new Map<string, Question[]>();
  const seen = new Map<string, string>();

  for (const file of files) {
    const relative = `content/questions/${file}`;
    let raw: unknown;
    try {
      raw = readJson(path.join(dir, file));
    } catch (error) {
      issues.push(`${relative}: невалидный JSON — ${(error as Error).message}`);
      continue;
    }
    if (!Array.isArray(raw)) {
      issues.push(`${relative}: ожидается JSON-массив`);
      continue;
    }
    const parsed = questionSchema.array().safeParse(raw);
    if (!parsed.success) {
      issues.push(...formatIssues(relative, parsed.error));
      continue;
    }
    const list = parsed.data as unknown as Question[];
    byFile.set(file, list);
    for (const question of list) {
      if (seen.has(question.id)) {
        issues.push(`${relative}: дублируется id "${question.id}" (уже есть в ${seen.get(question.id)})`);
        continue;
      }
      seen.set(question.id, relative);
      items.push(question);
    }
  }
  return { items, issues, byFile };
}

function collectArray<T>(
  relativePath: string,
  schema: { array: () => { safeParse: (value: unknown) => { success: true; data: unknown } | { success: false; error: { issues: Array<{ path: PropertyKey[]; message: string }> } } } },
  idOf: (item: T) => string,
): Collected<T> {
  const filePath = path.join(ROOT, relativePath);
  const issues: string[] = [];
  if (!fs.existsSync(filePath)) {
    return { items: [], issues: [`${relativePath}: файл не найден`], byFile: new Map() };
  }
  let raw: unknown;
  try {
    raw = readJson(filePath);
  } catch (error) {
    return {
      items: [],
      issues: [`${relativePath}: невалидный JSON — ${(error as Error).message}`],
      byFile: new Map(),
    };
  }
  const parsed = schema.array().safeParse(raw);
  if (!parsed.success) {
    return { items: [], issues: formatIssues(relativePath, parsed.error), byFile: new Map() };
  }
  const items = parsed.data as T[];
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    const id = idOf(item);
    if (seen.has(id)) {
      issues.push(`${relativePath}: дублируется id "${id}"`);
      continue;
    }
    seen.add(id);
    unique.push(item);
  }
  return { items: unique, issues, byFile: new Map([[relativePath, unique]]) };
}

export function collectTasks(): Collected<Task> {
  const dir = path.join(CONTENT_DIR, "tasks");
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((file) => file.endsWith(".json")).sort()
    : [];
  const items: Task[] = [];
  const issues: string[] = [];
  const byFile = new Map<string, Task[]>();
  const seen = new Set<string>();
  for (const file of files) {
    const relative = `content/tasks/${file}`;
    let raw: unknown;
    try {
      raw = readJson(path.join(dir, file));
    } catch (error) {
      issues.push(`${relative}: невалидный JSON — ${(error as Error).message}`);
      continue;
    }
    const listRaw = Array.isArray(raw) ? raw : [raw];
    for (const [index, entry] of listRaw.entries()) {
      const parsed = taskSchema.safeParse(entry);
      if (!parsed.success) {
        issues.push(...formatIssues(`${relative}${Array.isArray(raw) ? `[${index}]` : ""}`, parsed.error));
        continue;
      }
      const task = parsed.data as Task;
      if (seen.has(task.slug)) {
        issues.push(`${relative}: дублируется slug "${task.slug}"`);
        continue;
      }
      seen.add(task.slug);
      items.push(task);
      const list = byFile.get(file) ?? [];
      list.push(task);
      byFile.set(file, list);
    }
  }
  return { items, issues, byFile };
}

export function collectPatterns(): Collected<Pattern> {
  return collectArray<Pattern>("content/patterns.json", patternSchema, (item) => item.id);
}

export function collectDiagnostic(): Collected<DiagnosticQuestion> {
  return collectArray<DiagnosticQuestion>(
    "content/diagnostic.json",
    diagnosticQuestionSchema,
    (item) => item.id,
  );
}

export function collectVocabulary(): Collected<VocabEntry> {
  return collectArray<VocabEntry>("content/english/vocabulary.json", vocabEntrySchema, (item) => item.id);
}

export function collectPhrases(): Collected<PhraseEntry> {
  return collectArray<PhraseEntry>("content/english/phrases.json", phraseEntrySchema, (item) => item.id);
}

export function sortQuestions(questions: Question[]): Question[] {
  return questions
    .map((question, index) => ({ question, index }))
    .sort((a, b) => {
      const orderA = TRACKS.findIndex((track) => track.id === a.question.track);
      const orderB = TRACKS.findIndex((track) => track.id === b.question.track);
      return orderA !== orderB ? orderA - orderB : a.index - b.index;
    })
    .map(({ question }) => question);
}
