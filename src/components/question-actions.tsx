"use client";

import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import { Bookmark, Check, CircleHelp, NotebookPen, RefreshCw, X } from "lucide-react";
import { formatDueLabel, formatInterval } from "@/lib/srs";
import { getDb, reviewQuestion, saveNote, toggleBookmark } from "@/lib/db";
import type { TrackId } from "@/lib/tracks";
import type { AnswerResult } from "@/lib/types";
import { useNow } from "@/lib/use-now";

export function BookmarkButton({ id }: { id: string }) {
  const bookmark = useLiveQuery(() => getDb().bookmarks.get(id), [id], undefined);
  const active = bookmark?.bookmarked === 1;

  return (
    <button
      type="button"
      onClick={() => void toggleBookmark(id)}
      aria-pressed={active}
      className={clsx(
        "btn btn-secondary btn-sm",
        active && "!border-accent/40 !bg-accent-soft",
      )}
      title={active ? "Убрать из избранного" : "Добавить в избранное"}
    >
      <Bookmark size={14} className={active ? "fill-accent text-accent" : ""} />
      {active ? "В избранном" : "В избранное"}
    </button>
  );
}

const GRADE_OPTIONS: Array<{
  result: AnswerResult;
  label: string;
  hint: string;
  icon: typeof X;
  className: string;
}> = [
  {
    result: "dont",
    label: "Не знаю",
    hint: "Вернём через 10 минут",
    icon: X,
    className: "border-bad/25 bg-bad-soft/70 text-bad hover:bg-bad-soft",
  },
  {
    result: "again",
    label: "Повторить",
    hint: "Сократим интервал",
    icon: RefreshCw,
    className: "border-warn/25 bg-warn-soft/70 text-warn hover:bg-warn-soft",
  },
  {
    result: "know",
    label: "Знаю",
    hint: "Увеличим интервал",
    icon: Check,
    className: "border-good/30 bg-good-soft text-good hover:bg-good-soft/80",
  },
];

export function QuestionActions({
  id,
  track,
  variant = "full",
}: {
  id: string;
  track: TrackId;
  variant?: "full" | "compact";
}) {
  const now = useNow();
  const progress = useLiveQuery(() => getDb().progress.get(id), [id], undefined);
  const note = useLiveQuery(() => getDb().notes.get(id), [id], undefined);
  const [pending, setPending] = useState<AnswerResult | null>(null);
  const [saved, setSaved] = useState(false);

  const grade = async (result: AnswerResult) => {
    setPending(result);
    try {
      await reviewQuestion(id, track, result);
    } finally {
      setPending(null);
    }
  };

  const submitNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("note") ?? "");
    await saveNote(id, value.trim());
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const dueText =
    progress && now
      ? progress.dueAt <= now
        ? "Пора повторить сейчас"
        : `Следующее повторение — ${formatDueLabel(progress.dueAt, now)}`
      : null;

  return (
    <div className="card-flat p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="kicker mb-1">Проверьте себя</p>
          <h2 className="display text-xl font-bold">Насколько уверенно вы ответили?</h2>
        </div>
        {progress && (
          <span className="chip !bg-surface-2 !text-[11px]">
            {progress.status === "mastered" ? "Освоено" : "В процессе"} · серия {progress.reps}
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {GRADE_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.result}
              type="button"
              onClick={() => void grade(option.result)}
              disabled={pending !== null}
              className={clsx(
                "flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-60",
                option.className,
              )}
            >
              <Icon size={18} strokeWidth={2.4} className="shrink-0" />
              <span>
                <span className="block text-sm font-bold">{option.label}</span>
                <span className="block text-[11px] font-medium opacity-80">
                  {pending === option.result ? "Сохраняем…" : option.hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 min-h-5 text-xs text-muted" aria-live="polite">
        {dueText ? (
          <span>
            {dueText}
            {progress && progress.intervalDays > 0 ? ` · интервал ${formatInterval(progress.intervalDays)}` : ""}
          </span>
        ) : (
          <span>Отметьте честно: алгоритм сам подберёт следующий интервал повторения.</span>
        )}
      </div>

      {variant === "full" && (
        <details className="group mt-5 border-t border-line pt-5">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-fg">
            <NotebookPen size={15} />
            Личная заметка
            <span className="ml-auto text-xs font-normal text-faint">
              {note?.note ? "сохранена" : "пока пусто"}
            </span>
          </summary>
          <form onSubmit={(event) => void submitNote(event)} className="mt-3">
            <textarea
              key={note?.updatedAt ?? "empty"}
              name="note"
              defaultValue={note?.note ?? ""}
              rows={3}
              onChange={() => setSaved(false)}
              placeholder="Своими словами, пример из проекта, что запомнить…"
              className="input min-h-[92px] resize-y text-sm leading-relaxed"
            />
            <div className="mt-2 flex items-center gap-3">
              <button type="submit" className="btn btn-secondary btn-sm">
                Сохранить заметку
              </button>
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-good">
                  <Check size={13} /> Сохранено
                </span>
              )}
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-faint">
                <CircleHelp size={12} /> Заметки синхронизируются вместе с прогрессом
              </span>
            </div>
          </form>
        </details>
      )}
    </div>
  );
}
