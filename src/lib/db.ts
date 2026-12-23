import Dexie, { type Table } from "dexie";
import type { TrackId } from "./tracks";
import type { AnswerResult, SrsState, ReviewStatus } from "./types";
import { DAY_MS, gradeSrs, startOfDay } from "./srs";

export type ProgressRecord = SrsState & {
  id: string;
  track: TrackId;
  note?: string;
};

export type BookmarkRecord = {
  id: string;
  bookmarked: 0 | 1;
  /**
   * Личная отметка «Важное / трудно понял». Хранится в той же таблице, что и закладки,
   * чтобы использовать существующую синхронизацию без изменения схемы Supabase.
   * Для вопросов id совпадает с id вопроса, для остальных сущностей — `task:<slug>`,
   * `vocab:<id>`, `phrase:<id>`, `pattern:<id>`.
   */
  important?: 0 | 1;
  updatedAt: number;
};

export type NoteRecord = {
  id: string;
  note: string;
  updatedAt: number;
};

export type TaskRecord = {
  id: string;
  draft: string;
  status: "in_progress" | "solved";
  attempts: number;
  solvedAt?: number;
  updatedAt: number;
};

export type ActivityKind = "review" | "english" | "task" | "mock" | "assessment";

export type ActivityRecord = {
  id: string;
  kind: ActivityKind;
  refId: string;
  result?: string;
  at: number;
};

export type MockAnswer = {
  id: string;
  track: TrackId;
  correct: boolean;
};

export type MockRecord = {
  id: string;
  config: {
    tracks: TrackId[];
    count: number;
    minutes: number;
  };
  answers: MockAnswer[];
  score: number;
  total: number;
  startedAt: number;
  finishedAt: number;
  updatedAt: number;
};

export type SettingRecord = {
  key: string;
  value: unknown;
  updatedAt: number;
};

export type EnglishProgressRecord = SrsState & {
  id: string;
  deck: "vocab" | "phrase";
};

export type AssessmentAnswer = {
  id: string;
  track: TrackId;
  correct: boolean;
  selected: number | null;
};

export type AssessmentRecord = {
  id: string;
  startedAt: number;
  finishedAt: number;
  answers: AssessmentAnswer[];
  byTrack: Record<string, { correct: number; total: number }>;
  score: number;
  total: number;
  updatedAt: number;
};

export type BackupPayload = {
  app: "upskills";
  version: 1;
  exportedAt: number;
  progress: ProgressRecord[];
  bookmarks: BookmarkRecord[];
  notes: NoteRecord[];
  taskProgress: TaskRecord[];
  activity: ActivityRecord[];
  mocks: MockRecord[];
  settings: SettingRecord[];
  englishProgress: EnglishProgressRecord[];
  assessments: AssessmentRecord[];
};

class UpsKillsDatabase extends Dexie {
  progress!: Table<ProgressRecord, string>;
  bookmarks!: Table<BookmarkRecord, string>;
  notes!: Table<NoteRecord, string>;
  taskProgress!: Table<TaskRecord, string>;
  activity!: Table<ActivityRecord, string>;
  mocks!: Table<MockRecord, string>;
  settings!: Table<SettingRecord, string>;
  englishProgress!: Table<EnglishProgressRecord, string>;
  assessments!: Table<AssessmentRecord, string>;

  constructor() {
    super("upskills");
    this.version(1).stores({
      progress: "id, track, dueAt, status, updatedAt, lastReviewedAt",
      bookmarks: "id, updatedAt",
      notes: "id, updatedAt",
      taskProgress: "id, status, updatedAt, solvedAt",
      activity: "id, at, kind, refId",
      mocks: "id, finishedAt, updatedAt",
      settings: "key, updatedAt",
      englishProgress: "id, dueAt, updatedAt",
      assessments: "id, finishedAt, updatedAt",
    });
  }
}

let database: UpsKillsDatabase | null = null;

export function getDb(): UpsKillsDatabase {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is available only in the browser");
  }
  if (!database) database = new UpsKillsDatabase();
  return database;
}

export const DEFAULT_SETTINGS = {
  dailyGoal: 15,
  newGoal: 5,
} as const;

let lastTimestamp = 0;

/** Локально монотонная метка времени для last-write-wins синхронизации. */
export function nextTimestamp(): number {
  const now = Date.now();
  lastTimestamp = Math.max(now, lastTimestamp + 1);
  return lastTimestamp;
}

export function notifyLocalChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("upskills:changed"));
  }
}

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function toSrsSeed(record: SrsState | undefined) {
  if (!record) return undefined;
  return {
    reps: record.reps,
    intervalDays: record.intervalDays,
    dueAt: record.dueAt,
    lapses: record.lapses,
    status: record.status as ReviewStatus,
    lastResult: record.lastResult,
    lastReviewedAt: record.lastReviewedAt,
  };
}

export async function reviewQuestion(
  questionId: string,
  track: TrackId,
  result: AnswerResult,
): Promise<ProgressRecord> {
  const db = getDb();
  const now = nextTimestamp();
  const existing = await db.progress.get(questionId);
  const graded = gradeSrs(toSrsSeed(existing), result, now);
  const record: ProgressRecord = {
    ...graded,
    id: questionId,
    track,
    note: existing?.note,
    updatedAt: now,
  };
  await db.transaction("rw", db.progress, db.activity, async () => {
    await db.progress.put(record);
    await db.activity.add({
      id: makeId(),
      kind: "review",
      refId: questionId,
      result,
      at: now,
    });
  });
  notifyLocalChange();
  return record;
}

export async function reviewEnglish(
  entryId: string,
  deck: "vocab" | "phrase",
  result: AnswerResult,
): Promise<EnglishProgressRecord> {
  const db = getDb();
  const now = nextTimestamp();
  const existing = await db.englishProgress.get(entryId);
  const graded = gradeSrs(toSrsSeed(existing), result, now);
  const record: EnglishProgressRecord = {
    ...graded,
    id: entryId,
    deck,
    updatedAt: now,
  };
  await db.transaction("rw", db.englishProgress, db.activity, async () => {
    await db.englishProgress.put(record);
    await db.activity.add({
      id: makeId(),
      kind: "english",
      refId: entryId,
      result,
      at: now,
    });
  });
  notifyLocalChange();
  return record;
}

export async function toggleBookmark(id: string): Promise<boolean> {
  const db = getDb();
  const existing = await db.bookmarks.get(id);
  const next = existing?.bookmarked === 1 ? 0 : 1;
  await db.bookmarks.put({
    ...existing,
    id,
    bookmarked: next,
    important: existing?.important ?? 0,
    updatedAt: nextTimestamp(),
  });
  notifyLocalChange();
  return next === 1;
}

/**
 * Переключает личную отметку «Важное / трудно понял», не затрагивая закладку.
 * Ключ: id вопроса, либо `task:<slug>`, `vocab:<id>`, `phrase:<id>`, `pattern:<id>`.
 */
export async function toggleImportant(key: string): Promise<boolean> {
  const db = getDb();
  const existing = await db.bookmarks.get(key);
  const next = existing?.important === 1 ? 0 : 1;
  await db.bookmarks.put({
    ...existing,
    id: key,
    bookmarked: existing?.bookmarked ?? 0,
    important: next,
    updatedAt: nextTimestamp(),
  });
  notifyLocalChange();
  return next === 1;
}

export async function saveNote(id: string, note: string): Promise<void> {
  const db = getDb();
  await db.notes.put({ id, note, updatedAt: nextTimestamp() });
  notifyLocalChange();
}

export async function setSettingValue<T>(key: keyof typeof DEFAULT_SETTINGS, value: T): Promise<void> {
  const db = getDb();
  await db.settings.put({ key, value, updatedAt: nextTimestamp() });
  notifyLocalChange();
}

export async function getSettingValue<T>(
  key: keyof typeof DEFAULT_SETTINGS,
  fallback: T,
): Promise<T> {
  const row = await getDb().settings.get(key);
  return (row?.value as T | undefined) ?? fallback;
}

export async function saveTaskDraft(id: string, draft: string): Promise<TaskRecord> {
  const db = getDb();
  const existing = await db.taskProgress.get(id);
  const now = nextTimestamp();
  const record: TaskRecord = {
    id,
    draft,
    status: existing?.status ?? "in_progress",
    attempts: existing?.attempts ?? 0,
    solvedAt: existing?.solvedAt,
    updatedAt: now,
  };
  await db.taskProgress.put(record);
  notifyLocalChange();
  return record;
}

export async function markTaskAttempt(id: string, passed: boolean): Promise<TaskRecord> {
  const db = getDb();
  const existing = await db.taskProgress.get(id);
  const now = nextTimestamp();
  const wasSolved = existing?.status === "solved";
  const record: TaskRecord = {
    id,
    draft: existing?.draft ?? "",
    status: passed || wasSolved ? "solved" : "in_progress",
    attempts: (existing?.attempts ?? 0) + 1,
    solvedAt: existing?.solvedAt ?? (passed ? now : undefined),
    updatedAt: now,
  };
  await db.transaction("rw", db.taskProgress, db.activity, async () => {
    await db.taskProgress.put(record);
    if (passed && !wasSolved) {
      await db.activity.add({
        id: makeId(),
        kind: "task",
        refId: id,
        result: "solved",
        at: now,
      });
    }
  });
  notifyLocalChange();
  return record;
}

export async function saveMockSession(input: {
  config: MockRecord["config"];
  answers: MockAnswer[];
  startedAt: number;
  finishedAt: number;
}): Promise<MockRecord> {
  const db = getDb();
  const now = nextTimestamp();
  const score = input.answers.filter((answer) => answer.correct).length;
  const record: MockRecord = {
    id: makeId(),
    config: input.config,
    answers: input.answers,
    score,
    total: input.answers.length,
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
    updatedAt: now,
  };
  await db.transaction("rw", db.mocks, db.activity, async () => {
    await db.mocks.put(record);
    await db.activity.add({
      id: makeId(),
      kind: "mock",
      refId: record.id,
      result: `${score}/${record.total}`,
      at: now,
    });
  });
  notifyLocalChange();
  return record;
}

export async function saveAssessment(input: {
  startedAt: number;
  finishedAt: number;
  answers: AssessmentAnswer[];
  byTrack: Record<string, { correct: number; total: number }>;
}): Promise<AssessmentRecord> {
  const db = getDb();
  const now = nextTimestamp();
  const score = input.answers.filter((answer) => answer.correct).length;
  const record: AssessmentRecord = {
    id: makeId(),
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
    answers: input.answers,
    byTrack: input.byTrack,
    score,
    total: input.answers.length,
    updatedAt: now,
  };
  await db.transaction("rw", db.assessments, db.activity, async () => {
    await db.assessments.put(record);
    await db.activity.add({
      id: makeId(),
      kind: "assessment",
      refId: record.id,
      result: `${score}/${record.total}`,
      at: now,
    });
  });
  notifyLocalChange();
  return record;
}

export async function exportBackup(): Promise<BackupPayload> {
  const db = getDb();
  const [
    progress,
    bookmarks,
    notes,
    taskProgress,
    activity,
    mocks,
    settings,
    englishProgress,
    assessments,
  ] = await Promise.all([
    db.progress.toArray(),
    db.bookmarks.toArray(),
    db.notes.toArray(),
    db.taskProgress.toArray(),
    db.activity.toArray(),
    db.mocks.toArray(),
    db.settings.toArray(),
    db.englishProgress.toArray(),
    db.assessments.toArray(),
  ]);
  return {
    app: "upskills",
    version: 1,
    exportedAt: Date.now(),
    progress,
    bookmarks,
    notes,
    taskProgress,
    activity,
    mocks,
    settings,
    englishProgress,
    assessments,
  };
}

function mergeByKey<T>(
  local: T[],
  incoming: T[],
  keyOf: (item: T) => string,
  updatedAtOf: (item: T) => number = (item) => (item as { updatedAt: number }).updatedAt,
): T[] {
  const map = new Map(local.map((item) => [keyOf(item), item]));
  for (const item of incoming) {
    if (!item || typeof item !== "object") continue;
    const key = keyOf(item);
    const existing = map.get(key);
    if (!existing || updatedAtOf(item) > updatedAtOf(existing)) {
      map.set(key, item);
    }
  }
  return [...map.values()];
}

/** Мягкое слияние резервной копии с локальными данными: побеждает более свежая запись. */
export async function importBackup(payload: BackupPayload): Promise<{ imported: number }> {
  if (!payload || payload.app !== "upskills" || payload.version !== 1) {
    throw new Error("Это не резервная копия upskills версии 1");
  }
  const db = getDb();
  const [progress, bookmarks, notes, taskProgress, activity, mocks, settings, englishProgress, assessments] =
    await Promise.all([
      db.progress.toArray(),
      db.bookmarks.toArray(),
      db.notes.toArray(),
      db.taskProgress.toArray(),
      db.activity.toArray(),
      db.mocks.toArray(),
      db.settings.toArray(),
      db.englishProgress.toArray(),
      db.assessments.toArray(),
    ]);

  const merged = {
    progress: mergeByKey(progress, payload.progress ?? [], (item) => item.id),
    bookmarks: mergeByKey(bookmarks, payload.bookmarks ?? [], (item) => item.id),
    notes: mergeByKey(notes, payload.notes ?? [], (item) => item.id),
    taskProgress: mergeByKey(taskProgress, payload.taskProgress ?? [], (item) => item.id),
    activity: mergeByKey(activity, payload.activity ?? [], (item) => item.id, (item) => item.at),
    mocks: mergeByKey(mocks, payload.mocks ?? [], (item) => item.id),
    settings: mergeByKey(settings, payload.settings ?? [], (item) => item.key),
    englishProgress: mergeByKey(englishProgress, payload.englishProgress ?? [], (item) => item.id),
    assessments: mergeByKey(assessments, payload.assessments ?? [], (item) => item.id),
  };

  await db.transaction(
    "rw",
    [
      db.progress,
      db.bookmarks,
      db.notes,
      db.taskProgress,
      db.activity,
      db.mocks,
      db.settings,
      db.englishProgress,
      db.assessments,
    ],
    async () => {
      await Promise.all([
        db.progress.bulkPut(merged.progress),
        db.bookmarks.bulkPut(merged.bookmarks),
        db.notes.bulkPut(merged.notes),
        db.taskProgress.bulkPut(merged.taskProgress),
        db.activity.bulkPut(merged.activity),
        db.mocks.bulkPut(merged.mocks),
        db.settings.bulkPut(merged.settings),
        db.englishProgress.bulkPut(merged.englishProgress),
        db.assessments.bulkPut(merged.assessments),
      ]);
    },
  );
  notifyLocalChange();
  const imported =
    merged.progress.length +
    merged.bookmarks.length +
    merged.notes.length +
    merged.taskProgress.length +
    merged.activity.length +
    merged.mocks.length +
    merged.settings.length +
    merged.englishProgress.length +
    merged.assessments.length;
  return { imported };
}

export async function clearLocalData(): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [
      db.progress,
      db.bookmarks,
      db.notes,
      db.taskProgress,
      db.activity,
      db.mocks,
      db.settings,
      db.englishProgress,
      db.assessments,
    ],
    async () => {
      await Promise.all([
        db.progress.clear(),
        db.bookmarks.clear(),
        db.notes.clear(),
        db.taskProgress.clear(),
        db.activity.clear(),
        db.mocks.clear(),
        db.settings.clear(),
        db.englishProgress.clear(),
        db.assessments.clear(),
      ]);
    },
  );
  notifyLocalChange();
}

export function dueProgress(records: ProgressRecord[] | undefined, now = Date.now()) {
  return (records ?? []).filter((record) => record.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

export function reviewedToday(activity: ActivityRecord[] | undefined, now = Date.now()): number {
  const start = startOfDay(now);
  return (activity ?? []).filter(
    (event) =>
      event.at >= start &&
      event.at < start + DAY_MS &&
      (event.kind === "review" || event.kind === "english"),
  ).length;
}

export type { AnswerResult, ReviewStatus, SrsState, TrackId };
