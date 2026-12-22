import {
  collectDiagnostic,
  collectPatterns,
  collectPhrases,
  collectQuestions,
  collectTasks,
  collectVocabulary,
} from "./content-io";
import { TRACKS } from "../src/lib/tracks";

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

  // Диагностика: по 2 вопроса на каждый трек, кроме behavioral.
  const diagCounts = new Map<string, number>();
  for (const item of diagnostic.items) {
    diagCounts.set(item.track, (diagCounts.get(item.track) ?? 0) + 1);
  }
  if (diagnostic.items.length !== 26) {
    issues.push(`Диагностика: вопросов ${diagnostic.items.length}, ожидается 26`);
  }
  for (const track of TRACKS) {
    if (track.id === "behavioral") {
      if ((diagCounts.get(track.id) ?? 0) > 0) {
        issues.push("Диагностика: behavioral не должен входить в стартовый срез");
      }
      continue;
    }
    const actual = diagCounts.get(track.id) ?? 0;
    if (actual !== 2) {
      issues.push(`Диагностика: трек ${track.id} — ${actual} вопрос(ов), ожидается 2`);
    }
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
