export const GRADES = ["junior", "middle", "senior"] as const;

export type Grade = (typeof GRADES)[number];

export const ALL_GRADES: Grade[] = [...GRADES];

export const GRADE_LABELS: Record<Grade, string> = {
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
};

export type GradePreset = {
  id: string;
  label: string;
  description: string;
  grades: Grade[];
};

export const GRADE_PRESETS: GradePreset[] = [
  {
    id: "junior",
    label: "Начинаю с нуля",
    description: "Только Junior",
    grades: ["junior"],
  },
  {
    id: "junior-middle",
    label: "Джуниор → мидл",
    description: "Junior + Middle",
    grades: ["junior", "middle"],
  },
  {
    id: "middle",
    label: "Уровень Middle",
    description: "Только Middle",
    grades: ["middle"],
  },
  {
    id: "middle-senior",
    label: "Мидл → сеньор",
    description: "Middle + Senior",
    grades: ["middle", "senior"],
  },
  {
    id: "senior",
    label: "Уровень Senior",
    description: "Только Senior",
    grades: ["senior"],
  },
  {
    id: "all",
    label: "Все уровни",
    description: "Junior + Middle + Senior",
    grades: [...ALL_GRADES],
  },
];

export function isGrade(value: unknown): value is Grade {
  return typeof value === "string" && (GRADES as readonly string[]).includes(value);
}

/** Приводит массив к каноническому порядку Junior → Middle → Senior без дублей. */
export function normalizeGrades(values: readonly unknown[]): Grade[] {
  const selected = new Set(values.filter(isGrade));
  return GRADES.filter((grade) => selected.has(grade));
}

/**
 * Разбирает `?levels=junior,middle`. Пустое/невалидное значение означает «все уровни».
 */
export function parseGradesParam(value: string | null | undefined): Grade[] {
  if (!value) return [...ALL_GRADES];
  const parsed = normalizeGrades(value.split(",").map((item) => item.trim().toLowerCase()));
  return parsed.length > 0 ? parsed : [...ALL_GRADES];
}

export function gradesToParam(grades: readonly Grade[]): string {
  return normalizeGrades(grades).join(",");
}

/** Переключает грейд; последний выбранный грейд нельзя снять — иначе нечего показывать. */
export function toggleGrade(current: readonly Grade[], grade: Grade): Grade[] {
  const selected = normalizeGrades(current);
  if (selected.includes(grade)) {
    if (selected.length === 1) return selected;
    return selected.filter((item) => item !== grade);
  }
  return normalizeGrades([...selected, grade]);
}

export function sameGrades(a: readonly Grade[], b: readonly Grade[]): boolean {
  return gradesToParam(a) === gradesToParam(b);
}

export function matchesGrades(level: Grade, selected: readonly Grade[]): boolean {
  return selected.length === 0 || selected.includes(level);
}
