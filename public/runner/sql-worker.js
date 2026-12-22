/* upskills SQL worker: настоящий PostgreSQL (PGlite/WASM). Сравнивает результат запроса с эталоном. */
import { PGlite } from "./pglite/index.js";

function normalizeValue(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = normalizeValue(value[key]);
    return out;
  }
  return value;
}

function canonicalRow(row) {
  const keys = Object.keys(row).sort();
  const out = {};
  for (const key of keys) out[key] = normalizeValue(row[key]);
  return JSON.stringify(out);
}

function runSql(db, sql) {
  return db.exec(sql).then((results) => {
    const last = Array.isArray(results) ? results[results.length - 1] : results;
    const rows = Array.isArray(last?.rows) ? last.rows : [];
    const fields = Array.isArray(last?.fields) ? last.fields.map((field) => field.name) : [];
    return { rows, fields };
  });
}

async function queryWithFreshDb(seed, sql) {
  const db = new PGlite();
  await db.waitReady;
  try {
    await db.exec(seed);
    return await runSql(db, sql);
  } finally {
    await db.close();
  }
}

function compareResults(actual, expected, ordered) {
  if (actual.fields.length !== expected.fields.length) return false;
  const actualRows = actual.rows.map(canonicalRow);
  const expectedRows = expected.rows.map(canonicalRow);
  if (actualRows.length !== expectedRows.length) return false;
  const a = ordered ? [...actualRows] : [...actualRows].sort();
  const b = ordered ? [...expectedRows] : [...expectedRows].sort();
  return a.every((value, index) => value === b[index]);
}

async function handleRun(payload) {
  const { runId, seed, userSql, solutionSql, ordered = false } = payload;
  const startedAt = performance.now();
  const startedAtNumber = Date.now();
  try {
    let actual;
    try {
      actual = await queryWithFreshDb(seed, userSql);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        type: "sql-result",
        runId,
        ok: false,
        passed: false,
        error: `PostgreSQL: ${message}`,
        durationMs: Math.round(performance.now() - startedAt),
      };
    }

    let expected;
    try {
      expected = await queryWithFreshDb(seed, solutionSql);
    } catch (error) {
      return {
        type: "sql-result",
        runId,
        ok: true,
        passed: false,
        internalError: `Ошибка в эталонном решении: ${error instanceof Error ? error.message : String(error)}`,
        durationMs: Math.round(performance.now() - startedAt),
      };
    }

    const passed = compareResults(actual, expected, Boolean(ordered));
    const limit = 200;
    return {
      type: "sql-result",
      runId,
      ok: true,
      passed,
      columns: actual.fields,
      rows: actual.rows.slice(0, limit).map((row) => {
        const out = {};
        for (const [key, value] of Object.entries(row)) out[key] = normalizeValue(value);
        return out;
      }),
      rowCount: actual.rows.length,
      expectedRowCount: expected.rows.length,
      truncated: actual.rows.length > limit,
      ordered: Boolean(ordered),
      durationMs: Math.round(performance.now() - startedAt),
      finishedAt: startedAtNumber + Math.round(performance.now() - startedAt),
    };
  } catch (error) {
    return {
      type: "sql-result",
      runId,
      ok: false,
      passed: false,
      error: error instanceof Error ? error.message : String(error),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }
}

self.onmessage = (event) => {
  const payload = event.data || {};
  if (payload.type !== "sql-run") return;
  void handleRun(payload).then((result) => self.postMessage(result));
};
