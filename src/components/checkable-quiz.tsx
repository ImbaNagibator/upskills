"use client";

import { useState } from "react";
import { Check, CircleHelp, RotateCcw } from "lucide-react";
import { QuizOptions } from "@/components/quiz-options";

type CheckableQuizProps = {
  options: string[];
  correctOption: number;
  className?: string;
};

/**
 * Варианты ответа с явной проверкой: клик по варианту только выбирает его.
 * Результат появляется после нажатия «Проверить ответ» или «Не знаю».
 */
export function CheckableQuiz({ options, correctOption, className }: CheckableQuizProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [unknown, setUnknown] = useState(false);

  const reset = () => {
    setChecked(false);
    setSelected(null);
    setUnknown(false);
  };

  const check = () => {
    if (selected === null) return;
    setUnknown(false);
    setChecked(true);
  };

  const markUnknown = () => {
    setSelected(null);
    setUnknown(true);
    setChecked(true);
  };

  return (
    <div className={className}>
      <QuizOptions
        options={options}
        correctOption={correctOption}
        value={selected}
        onChange={(index) => {
          if (!checked) setSelected(index);
        }}
        reveal={checked}
      />

      {checked && unknown && (
        <div
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-line bg-surface-2/70 px-3.5 py-3 text-sm leading-relaxed text-muted"
          role="status"
        >
          <CircleHelp size={16} className="mt-0.5 shrink-0 text-muted" />
          <span>
            Вы отметили <b className="font-semibold text-fg">«Не знаю»</b>. Правильный вариант подсвечен — разберите
            эталонный ответ ниже и вернитесь к вопросу позже.
          </span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2.5" aria-live="polite">
        {!checked ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected === null}
              onClick={check}
            >
              <Check size={16} strokeWidth={2.4} />
              Проверить ответ
            </button>
            <button type="button" className="btn btn-secondary" onClick={markUnknown}>
              <CircleHelp size={16} />
              Не знаю
            </button>
            <span className="text-xs leading-relaxed text-muted">
              {selected === null
                ? "Выберите вариант и нажмите «Проверить ответ» — или нажмите «Не знаю», чтобы увидеть правильный ответ."
                : "Ответ выбран. Результат появится только после нажатия «Проверить ответ»."}
            </span>
          </>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>
            <RotateCcw size={14} /> Пройти ещё раз
          </button>
        )}
      </div>
    </div>
  );
}
