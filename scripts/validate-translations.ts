import fs from "node:fs";
import path from "node:path";
import { questionSchema } from "../src/lib/content-schema";

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content");
const REQUIRE_ALL = process.argv.includes("--require-all");

type Issue = { file: string; id: string; message: string };

function walkJson(dir: string, prefix = ""): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkJson(path.join(dir, entry.name), rel));
    else if (entry.isFile() && entry.name.endsWith(".json")) out.push(rel);
  }
  return out;
}

function hasCyrillic(value: unknown): boolean {
  if (typeof value === "string") return /[А-Яа-яЁё]/.test(value);
  if (Array.isArray(value)) return value.some(hasCyrillic);
  if (value && typeof value === "object") return Object.values(value).some(hasCyrillic);
  return false;
}

const issues: Issue[] = [];
const byTrack = new Map<string, { translated: number; total: number; missing: string[] }>();

const files = walkJson(path.join(CONTENT, "questions"));
for (const rel of files) {
  const file = `questions/${rel}`;
  const full = path.join(CONTENT, file);
  const raw = JSON.parse(fs.readFileSync(full, "utf8")) as Array<Record<string, unknown>>;
  if (!Array.isArray(raw)) {
    issues.push({ file, id: "-", message: "not an array" });
    continue;
  }
  const parsed = questionSchema.array().safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    issues.push({
      file,
      id: String(first?.path?.[0] ?? "-"),
      message: `${first?.path?.join(".")}: ${first?.message}`,
    });
    continue;
  }
  for (const item of raw) {
    const id = String(item.id);
    const track = String(item.track);
    const stats = byTrack.get(track) ?? { translated: 0, total: 0, missing: [] };
    stats.total += 1;
    const en = item.en as Record<string, unknown> | undefined;
    if (!en) {
      stats.missing.push(id);
      byTrack.set(track, stats);
      continue;
    }
    stats.translated += 1;
    byTrack.set(track, stats);

    const req: Array<[string, number, number]> = [
      ["question", 8, 100000],
      ["shortAnswer", 30, 100000],
      ["answer", 300, 100000],
      ["pitfalls", 1, 100000],
      ["followUps", 1, 100000],
    ];
    for (const [key, min, max] of req) {
      const value = en[key];
      if (typeof value === "string") {
        if (value.length < min || value.length > max) {
          issues.push({ file, id, message: `en.${key} length ${value.length} out of range` });
        }
      } else if (Array.isArray(value)) {
        if (value.length < min || value.length > max) {
          issues.push({ file, id, message: `en.${key} has ${value.length} items` });
        }
      } else {
        issues.push({ file, id, message: `en.${key} is missing` });
      }
    }
    if (Array.isArray(item.pitfalls) && Array.isArray(en.pitfalls) && item.pitfalls.length !== en.pitfalls.length) {
      issues.push({ file, id, message: "en.pitfalls count mismatch" });
    }
    if (Array.isArray(item.followUps) && Array.isArray(en.followUps) && item.followUps.length !== en.followUps.length) {
      issues.push({ file, id, message: "en.followUps count mismatch" });
    }
    if (Array.isArray(item.options)) {
      if (!Array.isArray(en.options) || en.options.length !== item.options.length) {
        issues.push({ file, id, message: "en.options missing or count mismatch" });
      }
    }
    if (Array.isArray(item.rubric) && item.rubric.length > 0) {
      if (!Array.isArray(en.rubric) || en.rubric.length !== item.rubric.length) {
        issues.push({ file, id, message: "en.rubric missing or count mismatch" });
      }
    }
    if (!en.topic || typeof en.topic !== "string") {
      issues.push({ file, id, message: "en.topic missing" });
    }
    if (!Array.isArray(en.tags) || en.tags.length !== (item.tags as unknown[]).length) {
      issues.push({ file, id, message: "en.tags missing or count mismatch" });
    }
    if (hasCyrillic(en)) {
      issues.push({ file, id, message: "en contains Cyrillic characters" });
    }
  }
}

// Tasks / patterns / diagnostic / phrases coverage (simple en fields presence check).
function checkCollection(file: string, label: string, fields: string[]): { translated: number; total: number } {
  const full = path.join(CONTENT, file);
  if (!fs.existsSync(full)) return { translated: 0, total: 0 };
  const raw = JSON.parse(fs.readFileSync(full, "utf8")) as Array<Record<string, unknown>>;
  let translated = 0;
  for (const item of raw) {
    const en = item.en as Record<string, unknown> | undefined;
    if (!en) {
      if (REQUIRE_ALL) issues.push({ file, id: String(item.id ?? item.slug ?? "?"), message: `${label}: en missing` });
      continue;
    }
    for (const field of fields) {
      if (en[field] === undefined) {
        issues.push({ file, id: String(item.id ?? item.slug ?? "?"), message: `en.${field} missing` });
      }
    }
    if (hasCyrillic(en)) {
      issues.push({ file, id: String(item.id ?? item.slug ?? "?"), message: "en contains Cyrillic characters" });
    }
    translated += 1;
  }
  return { translated, total: raw.length };
}

const taskFiles = fs.existsSync(path.join(CONTENT, "tasks"))
  ? fs.readdirSync(path.join(CONTENT, "tasks")).filter((name) => name.endsWith(".json"))
  : [];
let tasksTranslated = 0;
let tasksTotal = 0;
for (const name of taskFiles) {
  const raw = JSON.parse(fs.readFileSync(path.join(CONTENT, "tasks", name), "utf8")) as Array<Record<string, unknown>>;
  tasksTotal += raw.length;
  for (const task of raw) {
    if (task.en) {
      tasksTranslated += 1;
      const en = task.en as Record<string, unknown>;
      for (const field of ["title", "summary", "statement", "explanation", "hints"]) {
        if (en[field] === undefined) issues.push({ file: `tasks/${name}`, id: String(task.slug), message: `en.${field} missing` });
      }
      if (Array.isArray(task.checklist) && task.checklist.length > 0 && (!Array.isArray(en.checklist) || en.checklist.length !== task.checklist.length)) {
        issues.push({ file: `tasks/${name}`, id: String(task.slug), message: "en.checklist missing or count mismatch" });
      }
      if (hasCyrillic(en)) issues.push({ file: `tasks/${name}`, id: String(task.slug), message: "en contains Cyrillic characters" });
    } else if (REQUIRE_ALL) {
      issues.push({ file: `tasks/${name}`, id: String(task.slug), message: "en missing" });
    }
  }
}

const diagnostic = checkCollection("diagnostic.json", "diagnostic", ["question", "options", "explanation"]);
const patterns = checkCollection("patterns.json", "patterns", ["essence", "problem", "whenToUse", "whenNotToUse"]);
const phrases = checkCollection("english/phrases.json", "phrases", ["context"]);

let totalTranslated = 0;
let totalQuestions = 0;
console.log("Переводы вопросов по трекам:");
for (const [track, stats] of [...byTrack.entries()].sort()) {
  totalTranslated += stats.translated;
  totalQuestions += stats.total;
  console.log(`  ${track.padEnd(14)} ${String(stats.translated).padStart(4)} / ${stats.total}${stats.missing.length ? `  (без перевода: ${stats.missing.length})` : ""}`);
}
console.log(`Итого вопросы: ${totalTranslated} / ${totalQuestions}`);
console.log(`Задачи: ${tasksTranslated} / ${tasksTotal}`);
console.log(`Диагностика: ${diagnostic.translated} / ${diagnostic.total}`);
console.log(`Паттерны: ${patterns.translated} / ${patterns.total}`);
console.log(`Фразы: ${phrases.translated} / ${phrases.total}`);

if (issues.length > 0) {
  console.error(`\nПроблемы переводов (${issues.length}):`);
  for (const issue of issues.slice(0, 60)) {
    console.error(`  ${issue.file} [${issue.id}]: ${issue.message}`);
  }
  if (issues.length > 60) console.error(`  ... и ещё ${issues.length - 60}`);
  process.exit(1);
}
if (REQUIRE_ALL) {
  const missingTotal = totalQuestions - totalTranslated;
  if (missingTotal > 0 || tasksTranslated < tasksTotal || diagnostic.translated < diagnostic.total || patterns.translated < patterns.total || phrases.translated < phrases.total) {
    console.error("\nНе все материалы переведены (--require-all).");
    process.exit(1);
  }
}
console.log("\nПереводы валидны.");
