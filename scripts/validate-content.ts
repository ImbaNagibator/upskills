import {
  collectDiagnostic,
  collectPatterns,
  collectPhrases,
  collectQuestions,
  collectTasks,
  collectVocabulary,
} from "./content-io";
import { TRACKS } from "../src/lib/tracks";
import { CURATED_TOPICS } from "../src/lib/taxonomy";

function main() {
  const issues: string[] = [];

  const questions = collectQuestions();
  issues.push(...questions.issues);
  const tasks = collectTasks();
  issues.push(...tasks.issues);
  const patterns = collectPatterns();
  issues.push(...patterns.issues);
  const diagnostic = collectDiagnostic();
  issues.push(...diagnostic.issues);
  const vocabulary = collectVocabulary();
  issues.push(...vocabulary.issues);
  const phrases = collectPhrases();
  issues.push(...phrases.issues);

  // Количество вопросов по трекам.
  const counts = new Map<string, number>();
  for (const question of questions.items) {
    counts.set(question.track, (counts.get(question.track) ?? 0) + 1);
  }
  console.log("\nВопросы по трекам:");
  for (const track of TRACKS) {
    const actual = counts.get(track.id) ?? 0;
    const ok = actual === track.count;
    console.log(
      `  ${ok ? "✓" : "✗"} ${track.id.padEnd(14)} ${String(actual).padStart(3)} / ${track.count}`,
    );
    if (!ok) {
      issues.push(`Трек ${track.id}: вопросов ${actual}, ожидается ${track.count}`);
    }
  }

  console.log(
    `\nИтого: вопросов ${questions.items.length}, задач ${tasks.items.length}, паттернов ${patterns.items.length}, диагностика ${diagnostic.items.length}, слов ${vocabulary.items.length}, фраз ${phrases.items.length}`,
  );

  // Диагностика: по 3 вопроса на каждый трек, кроме behavioral: junior, middle, senior.
  const diagCounts = new Map<string, number>();
  const diagLevels = new Map<string, Set<string>>();
  for (const item of diagnostic.items) {
    diagCounts.set(item.track, (diagCounts.get(item.track) ?? 0) + 1);
    const levels = diagLevels.get(item.track) ?? new Set<string>();
    levels.add(item.level);
    diagLevels.set(item.track, levels);
  }
  if (diagnostic.items.length !== 39) {
    issues.push(`Диагностика: вопросов ${diagnostic.items.length}, ожидается 39`);
  }
  for (const track of TRACKS) {
    if (track.id === "behavioral") {
      if ((diagCounts.get(track.id) ?? 0) > 0) {
        issues.push("Диагностика: behavioral не должен входить в стартовый срез");
      }
      continue;
    }
    const actual = diagCounts.get(track.id) ?? 0;
    if (actual !== 3) {
      issues.push(`Диагностика: трек ${track.id} — ${actual} вопрос(ов), ожидается 3`);
      continue;
    }
    const levels = diagLevels.get(track.id) ?? new Set<string>();
    for (const level of ["junior", "middle", "senior"]) {
      if (!levels.has(level)) {
        issues.push(`Диагностика: трек ${track.id} — нет вопроса уровня ${level}`);
      }
    }
  }

  // Сквозные темы и грейды.
  for (const topic of CURATED_TOPICS) {
    const count = questions.items.filter((question) => question.topics.includes(topic.id)).length;
    if (count === 0) issues.push(`Тема ${topic.id}: нет ни одного вопроса`);
  }
  console.log("\nВопросы по грейдам:");
  for (const track of TRACKS) {
    const counts = { junior: 0, middle: 0, senior: 0 };
    for (const question of questions.items) {
      if (question.track === track.id) counts[question.level] += 1;
    }
    console.log(
      `  ${track.id.padEnd(14)} J ${String(counts.junior).padStart(3)} · M ${String(counts.middle).padStart(3)} · S ${String(counts.senior).padStart(3)}`,
    );
  }

  // Задачи.
  if (tasks.items.length !== 50) {
    issues.push(`Задач: ${tasks.items.length}, ожидается 50`);
  }
  const taskKinds = new Map<string, number>();
  for (const task of tasks.items) taskKinds.set(task.kind, (taskKinds.get(task.kind) ?? 0) + 1);
  console.log(
    "Задачи по типам:",
    [...taskKinds.entries()].map(([kind, count]) => `${kind}=${count}`).join(", ") || "нет",
  );
  for (const [kind, min] of [
    ["js", 14],
    ["browser", 5],
    ["react", 9],
    ["html", 4],
    ["sql", 10],
    ["manual", 8],
  ] as const) {
    const actual = taskKinds.get(kind) ?? 0;
    if (actual < min) issues.push(`Задач kind=${kind}: ${actual}, минимум ${min}`);
  }

  // Паттерны, лексика, фразы.
  if (patterns.items.length !== 26) issues.push(`Паттернов: ${patterns.items.length}, ожидается 26`);
  if (vocabulary.items.length !== 120) issues.push(`Слов: ${vocabulary.items.length}, ожидается 120`);
  if (phrases.items.length !== 40) issues.push(`Фраз: ${phrases.items.length}, ожидается 40`);
  for (const phrase of phrases.items) {
    if (phrase.category === "interview" && phrases.items.filter((p) => p.category === "interview").length < 12) {
      issues.push("Фраз категории interview должно быть не меньше 12");
      break;
    }
  }

  // Заглушки и пустые источники.
  for (const question of questions.items) {
    if (/\b(lorem ipsum|TODO:|FIXME:)\b/i.test(question.answer)) {
      issues.push(`Вопрос ${question.id}: похоже на заглушку`);
    }
  }

  if (issues.length > 0) {
    console.error(`\nНайдено проблем: ${issues.length}`);
    for (const issue of issues.slice(0, 80)) console.error(`  - ${issue}`);
    if (issues.length > 80) console.error(`  ... и ещё ${issues.length - 80}`);
    process.exit(1);
  }

  console.log("\nКонтент валиден.");
}

main();
