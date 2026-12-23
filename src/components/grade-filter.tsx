"use client";

import clsx from "clsx";
import {
  GRADE_LABELS,
  GRADE_PRESETS,
  GRADES,
  sameGrades,
  toggleGrade,
  type Grade,
} from "@/lib/grades";
import { useI18n } from "@/components/i18n-provider";

const ACTIVE_CLASS: Record<Grade, string> = {
  junior: "border-good/50 bg-good-soft text-fg",
  middle: "border-info/45 bg-info-soft text-fg",
  senior: "border-accent/45 bg-accent-soft text-fg",
};

const DOT_CLASS: Record<Grade, string> = {
  junior: "bg-good",
  middle: "bg-info",
  senior: "bg-accent",
};

type GradeFilterProps = {
  value: Grade[];
  onChange: (grades: Grade[]) => void;
  counts?: Partial<Record<Grade, number>>;
  showPresets?: boolean;
  compact?: boolean;
  className?: string;
};

/**
 * Мультивыбор грейдов: можно выбрать любую комбинацию Junior / Middle / Senior.
 * Последний выбранный грейд снять нельзя; для быстрых сценариев есть пресеты
 * «Начинаю с нуля», «Джуниор → мидл», «Мидл → сеньор» и другие.
 */
export function GradeFilter({
  value,
  onChange,
  counts,
  showPresets = false,
  compact = false,
  className,
}: GradeFilterProps) {
  const { t } = useI18n();
  return (
    <div className={clsx("space-y-2", className)}>
      <div className={clsx("flex flex-wrap items-center", compact ? "gap-1.5" : "gap-2")} role="group" aria-label={t("Грейды вопросов")}>
        {!compact && <span className="mr-0.5 text-xs font-semibold text-muted">{t("Грейд:")}</span>}
        {GRADES.map((grade) => {
          const active = value.includes(grade);
          const count = counts?.[grade];
          return (
            <button
              key={grade}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(toggleGrade(value, grade))}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-colors",
                compact ? "h-9 px-2.5 text-xs" : "px-3 py-1.5 text-xs",
                active
                  ? ACTIVE_CLASS[grade]
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              <span
                className={clsx("h-1.5 w-1.5 rounded-full", active ? "bg-current opacity-70" : DOT_CLASS[grade])}
                aria-hidden="true"
              />
              {t(GRADE_LABELS[grade])}
              {typeof count === "number" && (
                <span className={clsx("font-mono text-[10px]", active ? "opacity-70" : "text-faint")}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {showPresets && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Готовые наборы грейдов")}>
          {GRADE_PRESETS.map((preset) => {
            const active = sameGrades(value, preset.grades);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                title={t(preset.description)}
                onClick={() => onChange([...preset.grades])}
                className={clsx(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-4 transition-colors",
                  active
                    ? "border-accent bg-accent-soft text-fg"
                    : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {t(preset.label)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
