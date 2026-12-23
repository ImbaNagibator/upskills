import { translate, type Locale } from "./i18n";
import type { AnswerResult, SrsState } from "./types";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;

/** Интервалы в днях для последовательных уверенных ответов. */
export const SRS_LADDER_DAYS = [1, 3, 7, 16, 35, 90] as const;

export type SrsSeed = Pick<
  SrsState,
  "reps" | "intervalDays" | "dueAt" | "lapses" | "status" | "lastResult" | "lastReviewedAt"
>;

export function createInitialSrs(now = Date.now()): SrsSeed {
  return {
    reps: 0,
    intervalDays: 0,
    dueAt: now,
    lapses: 0,
    status: "learning",
  };
}

/**
 * Упрощённый SM-2:
 * - know: шаг вперёд по лестнице 1 → 3 → 7 → 16 → 35 → 90 дней;
 * - again: шаг назад и сокращённый интервал;
 * - dont: сброс, возврат через 10 минут.
 */
export function gradeSrs(
  previous: SrsSeed | undefined,
  result: AnswerResult,
  now = Date.now(),
): SrsSeed {
  const base = previous ?? createInitialSrs(now);

  if (result === "know") {
    const reps = base.reps + 1;
    const intervalDays = SRS_LADDER_DAYS[Math.min(reps - 1, SRS_LADDER_DAYS.length - 1)];
    return {
      reps,
      intervalDays,
      dueAt: now + intervalDays * DAY_MS,
      lapses: base.lapses,
      status: reps >= 4 ? "mastered" : "learning",
      lastResult: result,
      lastReviewedAt: now,
    };
  }

  if (result === "again") {
    const reps = Math.max(0, base.reps - 1);
    const intervalDays =
      reps === 0
        ? 0.5
        : Math.max(1, Math.round(SRS_LADDER_DAYS[Math.min(reps - 1, SRS_LADDER_DAYS.length - 1)] / 2));
    return {
      reps,
      intervalDays,
      dueAt: now + intervalDays * DAY_MS,
      lapses: base.lapses,
      status: reps >= 4 ? "mastered" : "learning",
      lastResult: result,
      lastReviewedAt: now,
    };
  }

  return {
    reps: 0,
    intervalDays: 0,
    dueAt: now + 10 * MINUTE_MS,
    lapses: base.lapses + 1,
    status: "learning",
    lastResult: "dont",
    lastReviewedAt: now,
  };
}

export function isDue(progress: Pick<SrsState, "dueAt"> | undefined, now = Date.now()): boolean {
  return Boolean(progress && progress.dueAt <= now);
}

export function formatInterval(days: number, locale: Locale = "ru"): string {
  if (days <= 0) return translate(locale, "10 минут");
  if (days < 1) return translate(locale, "{n} ч", { n: Math.round(days * 24) });
  if (days === 1) return translate(locale, "1 день");
  if (days < 5) return translate(locale, "{n} дня", { n: days });
  return translate(locale, "{n} дней", { n: Math.round(days) });
}

export function formatDueLabel(dueAt: number, now = Date.now(), locale: Locale = "ru"): string {
  const diff = dueAt - now;
  if (diff <= 0) return translate(locale, "пора повторить");
  const days = diff / DAY_MS;
  if (days < 1) {
    const minutes = Math.max(1, Math.round(diff / MINUTE_MS));
    if (minutes < 60) return translate(locale, "через {n} мин", { n: minutes });
    return translate(locale, "через {n} ч", { n: Math.round(minutes / 60) });
  }
  if (days < 30) return translate(locale, "через {n} дн.", { n: Math.round(days) });
  return translate(locale, "через {n} мес.", { n: Math.round(days / 30) });
}

export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateStreak(timestamps: number[], now = Date.now()): number {
  const days = new Set(timestamps.map(dayKey));
  let cursor = startOfDay(now);
  if (!days.has(dayKey(cursor))) {
    cursor -= DAY_MS;
  }
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}
