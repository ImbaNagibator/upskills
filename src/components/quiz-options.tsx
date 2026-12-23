"use client";

import clsx from "clsx";
import { Check, X } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

type QuizOptionsProps = {
  options: string[];
  correctOption: number;
  /** Выбранный вариант. Компонент управляемый: выбор не проверяется, пока reveal = false. */
  value: number | null;
  onChange: (index: number) => void;
  /** Показывать ли правильный ответ и подсвечивать результат. */
  reveal: boolean;
  /** Блокировать выбор после проверки. */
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
  const { t } = useI18n();
  const locked = Boolean(reveal && lockAfterReveal);

  return (
    <div className={clsx("space-y-2", className)}>
      {options.map((option, index) => {
        const isChosen = value === index;
        const isCorrect = index === correctOption;
        const state = reveal
          ? isChosen
            ? isCorrect
              ? "correct"
              : "wrong"
            : isCorrect
              ? "answer"
              : "idle"
          : isChosen
            ? "selected"
            : "idle";
        return (
          <button
            key={`${index}-${option.slice(0, 12)}`}
            type="button"
            onClick={() => {
              if (!locked) onChange(index);
            }}
            disabled={locked}
            aria-pressed={isChosen}
            data-state={state}
            className={clsx(
              "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-colors",
              state === "idle" && "border-line bg-surface hover:border-line-strong hover:bg-surface-2",
              state === "selected" && "border-accent bg-accent-soft text-fg ring-1 ring-accent/25",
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
                state === "selected" && "border-accent bg-accent text-accent-fg",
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

      {reveal && value !== null && (
        <div
          className={clsx(
            "flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold leading-relaxed",
            value === correctOption ? "bg-good-soft text-good" : "bg-bad-soft text-bad",
          )}
          role="status"
        >
          <span>
            {value === correctOption
              ? t("Верно. Теперь проверьте, совпадает ли ваше объяснение с эталоном.")
              : t("Неверно. Правильный вариант — {letter}.", {
                  letter: LETTERS[correctOption] ?? correctOption + 1,
                })}
          </span>
        </div>
      )}
    </div>
  );
}
