"use client";

import type { Table } from "dexie";
import {
  getDb,
  notifyLocalChange,
  type ActivityRecord,
  type AssessmentRecord,
  type BookmarkRecord,
  type EnglishProgressRecord,
  type MockRecord,
  type NoteRecord,
  type ProgressRecord,
  type SettingRecord,
  type TaskRecord,
} from "./db";
import { getSupabase } from "./supabase";

export type SyncKind =
  | "progress"
  | "bookmark"
  | "note"
  | "task"
  | "activity"
  | "mock"
  | "setting"
  | "english"
  | "assessment";

export type SyncRecord = {
  kind: SyncKind;
  itemId: string;
  data: unknown;
  updatedAt: number;
};

type RemoteRow = {
  kind: SyncKind;
  item_id: string;
  data: unknown;
  updated_at: number;
};

const PAGE_SIZE = 1000;
const UPSERT_CHUNK = 400;

export function recordKey(record: Pick<SyncRecord, "kind" | "itemId">): string {
  return `${record.kind}:${record.itemId}`;
}

function collectFromTable<T>(
  kind: SyncKind,
  rows: T[],
  idOf: (row: T) => string,
  updatedAtOf: (row: T) => number,
): SyncRecord[] {
  return rows.map((row) => ({
    kind,
    itemId: idOf(row),
    data: row,
    updatedAt: updatedAtOf(row),
  }));
}

export async function collectLocalRecords(): Promise<SyncRecord[]> {
  const db = getDb();
  const [progress, bookmarks, notes, tasks, activity, mocks, settings, english, assessments] =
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

  return [
    ...collectFromTable<ProgressRecord>("progress", progress, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<BookmarkRecord>("bookmark", bookmarks, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<NoteRecord>("note", notes, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<TaskRecord>("task", tasks, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<ActivityRecord>("activity", activity, (row) => row.id, (row) => row.at),
    ...collectFromTable<MockRecord>("mock", mocks, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<SettingRecord>("setting", settings, (row) => row.key, (row) => row.updatedAt),
    ...collectFromTable<EnglishProgressRecord>("english", english, (row) => row.id, (row) => row.updatedAt),
    ...collectFromTable<AssessmentRecord>("assessment", assessments, (row) => row.id, (row) => row.updatedAt),
  ];
}

async function fetchRemoteRecords(userId: string): Promise<RemoteRow[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const rows: RemoteRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("user_items")
      .select("kind,item_id,data,updated_at")
      .eq("user_id", userId)
      .order("kind", { ascending: true })
      .order("item_id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as RemoteRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

async function mergeIntoTable<T extends { updatedAt: number }>(
  rows: RemoteRow[],
  table: Table<T, string>,
  idOf: (item: T) => string,
): Promise<number> {
  const local = await table.toArray();
  const map = new Map(local.map((item) => [idOf(item), item]));
  const toPut: T[] = [];
  for (const row of rows) {
    const item = row.data as T | null;
    if (!item || typeof item !== "object" || typeof row.updated_at !== "number") continue;
    const id = idOf(item);
    if (typeof id !== "string") continue;
    const existing = map.get(id);
    if (!existing || row.updated_at > existing.updatedAt) {
      map.set(id, item);
      toPut.push(item);
    }
  }
  if (toPut.length) await table.bulkPut(toPut);
  return toPut.length;
}

async function applyRemoteRecords(remote: RemoteRow[]): Promise<number> {
  const db = getDb();
  let applied = 0;

  const groups = new Map<SyncKind, RemoteRow[]>();
  for (const row of remote) {
    if (typeof row.updated_at !== "number") continue;
    const list = groups.get(row.kind) ?? [];
    list.push(row);
    groups.set(row.kind, list);
  }

  const {
    progress,
    bookmarks,
    notes,
    taskProgress,
    activity,
    mocks,
    settings,
    englishProgress,
    assessments,
  } = db;

  await db.transaction(
    "rw",
    [progress, bookmarks, notes, taskProgress, activity, mocks, settings, englishProgress, assessments],
    async () => {
      for (const [kind, rows] of groups) {
        switch (kind) {
          case "progress":
            applied += await mergeIntoTable(rows, progress, (item) => item.id);
            break;
          case "english":
            applied += await mergeIntoTable(rows, englishProgress, (item) => item.id);
            break;
          case "mock":
            applied += await mergeIntoTable(rows, mocks, (item) => item.id);
            break;
          case "assessment":
            applied += await mergeIntoTable(rows, assessments, (item) => item.id);
            break;
          case "bookmark":
            applied += await mergeIntoTable(rows, bookmarks, (item) => item.id);
            break;
          case "note":
            applied += await mergeIntoTable(rows, notes, (item) => item.id);
            break;
          case "task":
            applied += await mergeIntoTable(rows, taskProgress, (item) => item.id);
            break;
          case "setting":
            applied += await mergeIntoTable<SettingRecord>(rows, settings, (item) => item.key);
            break;
          case "activity": {
            const localIds = new Set((await activity.toArray()).map((item) => item.id));
            const toPut: ActivityRecord[] = [];
            for (const row of rows) {
              const item = row.data as ActivityRecord | null;
              if (!item || typeof item.id !== "string" || localIds.has(item.id)) continue;
              localIds.add(item.id);
              toPut.push(item);
            }
            if (toPut.length) await activity.bulkPut(toPut);
            applied += toPut.length;
            break;
          }
          default:
            break;
        }
      }
    },
  );

  return applied;
}

export type SyncResult = {
  pushed: number;
  pulled: number;
  applied: number;
};

/**
 * Полная синхронизация: забираем все записи пользователя, сливаем по
 * last-write-wins (updated_at) и отправляем локальные более свежие версии.
 * Данных мало (сотни записей), поэтому курсоры не нужны.
 */
export async function syncAll(userId: string): Promise<SyncResult> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase не настроен");

  const local = await collectLocalRecords();
  const remote = await fetchRemoteRecords(userId);

  const remoteMap = new Map<string, RemoteRow>();
  for (const row of remote) {
    remoteMap.set(recordKey({ kind: row.kind, itemId: row.item_id }), row);
  }

  const applied = await applyRemoteRecords(remote);

  const toPush: SyncRecord[] = [];
  for (const record of local) {
    const remoteRow = remoteMap.get(recordKey(record));
    if (!remoteRow || record.updatedAt > remoteRow.updated_at) {
      toPush.push(record);
    }
  }

  for (let index = 0; index < toPush.length; index += UPSERT_CHUNK) {
    const chunk = toPush.slice(index, index + UPSERT_CHUNK).map((record) => ({
      user_id: userId,
      kind: record.kind,
      item_id: record.itemId,
      data: record.data,
      updated_at: record.updatedAt,
    }));
    const { error } = await supabase
      .from("user_items")
      .upsert(chunk, { onConflict: "user_id,kind,item_id" });
    if (error) throw error;
  }

  if (applied > 0) notifyLocalChange();

  return { pushed: toPush.length, pulled: remote.length, applied };
}
