import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  PUBLIC_DATA_DIR,
  collectDiagnostic,
  collectPhrases,
  collectQuestions,
  collectVocabulary,
  sortQuestions,
} from "./content-io";

async function writeJson(name: string, data: unknown) {
  await writeFile(path.join(PUBLIC_DATA_DIR, name), JSON.stringify(data), "utf8");
}

async function main() {
  await mkdir(PUBLIC_DATA_DIR, { recursive: true });

  const questions = collectQuestions();
  if (questions.issues.length > 0) {
    console.error("Ошибки в вопросах:\n" + questions.issues.join("\n"));
    process.exit(1);
  }
  const sortedQuestions = sortQuestions(questions.items);

  const diagnostic = collectDiagnostic();
  const vocabulary = collectVocabulary();
  const phrases = collectPhrases();
  for (const [label, collected] of [
    ["diagnostic", diagnostic],
    ["vocabulary", vocabulary],
    ["phrases", phrases],
  ] as const) {
    if (collected.issues.length > 0) {
      console.error(`Ошибки в ${label}:\n` + collected.issues.join("\n"));
      process.exit(1);
    }
  }

  await writeJson("questions.json", sortedQuestions);
  await writeJson("diagnostic.json", diagnostic.items);
  await writeJson("english.json", {
    vocabulary: vocabulary.items,
    phrases: phrases.items,
  });

  console.log(
    `[data] questions: ${sortedQuestions.length}, diagnostic: ${diagnostic.items.length}, vocabulary: ${vocabulary.items.length}, phrases: ${phrases.items.length}`,
  );
}

void main();
