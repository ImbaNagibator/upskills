import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { PGlite } from "@electric-sql/pglite";
import { collectTasks } from "./content-io";
import type { Task } from "../src/lib/content-schema";

const JS_WORKER_SOURCE = readFileSync(path.join(process.cwd(), "public", "runner", "js-worker.js"), "utf8");

type WorkerTestResult = { name: string; passed: boolean; error?: string };
type WorkerDone = { results: WorkerTestResult[]; logs: string[]; durationMs: number };

const unhandled: string[] = [];
process.on("unhandledRejection", (reason) => {
  unhandled.push(reason instanceof Error ? reason.message : String(reason));
});

async function runJs(task: Task): Promise<WorkerDone> {
  let resolveDone: (value: WorkerDone) => void = () => {};
  const done = new Promise<WorkerDone>((resolve) => {
    resolveDone = resolve;
  });

  const selfObject: Record<string, unknown> = {
    postMessage(message: { type?: string; results?: WorkerTestResult[]; logs?: string[]; durationMs?: number }) {
      if (message?.type === "done") {
        resolveDone({
          results: message.results ?? [],
          logs: message.logs ?? [],
          durationMs: message.durationMs ?? 0,
        });
      }
    },
  };
  const sandbox: Record<string, unknown> = {
    self: selfObject,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    performance,
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(JS_WORKER_SOURCE, context, { filename: "js-worker.js" });
  const onmessage = selfObject.onmessage as (event: { data: unknown }) => Promise<void>;
  if (typeof onmessage !== "function") throw new Error("js-worker.js: self.onmessage не задан");
  void onmessage({
    data: {
      runId: `test-${task.slug}`,
      userCode: task.solution,
      tests: task.tests,
      perTestTimeoutMs: 2500,
    },
  });

  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Таймаут выполнения задачи ${task.slug}`)), 9000);
  });
  return Promise.race([done, timeout]);
}

async function queryFresh(seed: string, sql: string): Promise<{ rows: Record<string, unknown>[]; fields: string[] }> {
  const db = new PGlite();
  await db.waitReady;
  try {
    await db.exec(seed);
    const results = await db.exec(sql);
    const last = Array.isArray(results) ? results[results.length - 1] : results;
    return {
      rows: (last?.rows ?? []) as Record<string, unknown>[],
      fields: (last?.fields ?? []).map((field: { name: string }) => field.name),
    };
  } finally {
    await db.close();
  }
}

function canonicalRow(row: Record<string, unknown>): string {
  const normalize = (value: unknown): unknown => {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "bigint") return value.toString();
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.keys(value as Record<string, unknown>)
          .sort()
          .map((key) => [key, normalize((value as Record<string, unknown>)[key])]),
      );
    }
    return value;
  };
  return JSON.stringify(normalize(row));
}

function canonicalResult(result: { rows: Record<string, unknown>[] }, ordered: boolean): string {
  const rows = result.rows.map(canonicalRow);
  return JSON.stringify(ordered ? rows : [...rows].sort());
}

async function main() {
  const collected = collectTasks();
  if (collected.issues.length > 0) {
    console.error(collected.issues.join("\n"));
    process.exit(1);
  }
  const tasks = collected.items;
  let failed = 0;

  const jsTasks = tasks.filter((task) => task.kind === "js");
  console.log(`\nJS-задачи: проверяем эталонные решения (${jsTasks.length})`);
  for (const task of jsTasks) {
    try {
      const result = await runJs(task);
      const passed = result.results.length > 0 && result.results.every((test) => test.passed);
      if (passed) {
        console.log(`  ✓ ${task.slug}: ${result.results.length} тестов, ${result.durationMs} мс`);
      } else {
        failed += 1;
        console.log(`  ✗ ${task.slug}:`);
        for (const test of result.results.filter((item) => !item.passed)) {
          console.log(`      — ${test.name}: ${test.error}`);
        }
      }
    } catch (error) {
      failed += 1;
      console.log(`  ✗ ${task.slug}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const sqlTasks = tasks.filter((task) => task.kind === "sql");
  console.log(`\nSQL-задачи: выполняем seed + solution в PGlite (${sqlTasks.length})`);
  for (const task of sqlTasks) {
    try {
      const first = await queryFresh(task.seed ?? "", task.solution);
      const second = await queryFresh(task.seed ?? "", task.solution);
      const stable = canonicalResult(first, Boolean(task.ordered)) === canonicalResult(second, Boolean(task.ordered));
      if (first.fields.length === 0 || first.rows.length === 0 || !stable) {
        failed += 1;
        console.log(
          `  ✗ ${task.slug}: rows=${first.rows.length}, fields=${first.fields.length}, stable=${stable}`,
        );
      } else {
        console.log(`  ✓ ${task.slug}: ${first.rows.length} строк, ${first.fields.length} колонок`);
      }
    } catch (error) {
      failed += 1;
      console.log(`  ✗ ${task.slug}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const browserTasks = tasks.filter((task) => task.kind === "react" || task.kind === "browser");
  const manualTasks = tasks.filter((task) => task.kind === "manual" || task.kind === "html");
  console.log(
    `\nБраузерные задачи (react/browser): ${browserTasks.length} — проверяются в браузере (см. E2E).`,
  );
  console.log(
    `Задачи с самопроверкой (manual/html): ${manualTasks.length} — проверяются по чек-листам и E2E.`,
  );

  if (unhandled.length > 0) {
    console.log(`\nНеобработанные отклонения промисов: ${unhandled.length}`);
    for (const item of unhandled.slice(0, 5)) console.log(`  — ${item}`);
  }

  if (failed > 0) {
    console.error(`\nПровалено проверок: ${failed}`);
    process.exit(1);
  }
  console.log(`\nЭталонные решения JS и SQL прошли проверки (${jsTasks.length + sqlTasks.length}).`);
  process.exit(0);
}

void main();
