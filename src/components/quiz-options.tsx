"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, RotateCcw, X } from "lucide-react";

type QuizOptionsProps = {
  options: string[];
  correctOption: number;
  /** Контролируемое значение (например, в режиме повторения). */
  value?: number | null;
  onChange?: (index: number) => void;
  /** Показывать ли правильный ответ. По умолчанию — сразу после выбора. */
  reveal?: boolean;
  /** Блокировать выбор после ответа. */
  lockAfterReveal?: boolean;
  className?: string;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuizOptions({
  options,
  correctOption,
  value,
  onChange,
  reveal,
  lockAfterReveal = true,
  className,
}: QuizOptionsProps) {
  const [internal, setInternal] = useState<number | null>(null);
  const controlled = value !== undefined;
  const chosen = controlled ? value : internal;
  const showResult = reveal ?? (!controlled && chosen !== null);
  const locked = Boolean(showResult && lockAfterReveal);

  const choose = (index: number) => {
    if (locked) return;
    if (controlled) {
      onChange?.(index);
    } else {
      setInternal(index);
      onChange?.(index);
    }
  };

  return (
    <div className={clsx("space-y-2", className)}>
      {options.map((option, index) => {
        const isChosen = chosen === index;
        const isCorrect = index === correctOption;
        const state = showResult && isChosen ? (isCorrect ? "correct" : "wrong") : showResult && isCorrect ? "answer" : "idle";
        return (
          <button
            key={`${index}-${option.slice(0, 12)}`}
            type="button"
            onClick={() => choose(index)}
            disabled={locked}
            aria-pressed={isChosen}
            className={clsx(
              "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors",
              state === "idle" && "border-line bg-surface hover:border-line-strong hover:bg-surface-2",
              state === "correct" && "border-good/60 bg-good-soft text-fg",
              state === "wrong" && "border-bad/60 bg-bad-soft text-fg",
              state === "answer" && "border-good/60 bg-good-soft/60 text-fg",
              locked && "cursor-default",
            )}
          >
            <span
              className={clsx(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold",
                state === "idle" && "border-line bg-surface-2 text-muted",
                state === "correct" && "border-good bg-good text-white",
                state === "wrong" && "border-bad bg-bad text-white",
                state === "answer" && "border-good bg-good text-white",
              )}
            >
              {state === "correct" || state === "answer" ? (
                <Check size={13} strokeWidth={3} />
              ) : state === "wrong" ? (
                <X size={13} strokeWidth={3} />
              ) : (
                LETTERS[index] ?? index + 1
              )}
            </span>
            <span className="flex-1">{option}</span>
          </button>
        );
      })}

      {showResult && chosen !== null && (
        <div
          className={clsx(
            "flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold",
            chosen === correctOption ? "bg-good-soft text-good" : "bg-bad-soft text-bad",
          )}
          role="status"
        >
          <span>
            {chosen === correctOption
              ? "Верно. Теперь проверьте, совпадает ли ваше объяснение с эталоном."
              : `Неверно. Правильный вариант — ${LETTERS[correctOption] ?? correctOption + 1}.`}
          </span>
          {!controlled && (
            <button
              type="button"
              onClick={() => setInternal(null)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold underline-offset-2 hover:underline"
            >
              <RotateCcw size={12} /> Ещё раз
            </button>
          )}
        </div>
      )}
    </div>
  );
}
