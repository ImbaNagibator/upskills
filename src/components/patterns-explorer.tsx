"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import { ChevronDown, Lightbulb, Search, ShieldAlert, Star, Wrench, X } from "lucide-react";
import { PageHeader } from "@/components/bits";
import { ImportantButton } from "@/components/important-button";
import { useI18n, useT } from "@/components/i18n-provider";
import type { Pattern } from "@/lib/content-schema";
import { localizePattern } from "@/lib/content-i18n";
import { getDb } from "@/lib/db";
import { flagKey } from "@/lib/flags";
import { pluralize } from "@/lib/i18n";
import { matchScore } from "@/lib/search";

const CATEGORY_LABELS: Record<Pattern["category"], string> = {
  creational: "Порождающие",
  structural: "Структурные",
  behavioral: "Поведенческие",
  architecture: "Архитектурные",
};

const CATEGORY_ORDER: Array<Pattern["category"]> = [
  "creational",
  "structural",
  "behavioral",
  "architecture",
];

const CATEGORY_COLORS: Record<Pattern["category"], string> = {
  creational: "#5b8def",
  structural: "#2fb7a5",
  behavioral: "#e88a44",
  architecture: "#a98cf0",
};

export function PatternsExplorer({ patterns }: { patterns: Pattern[] }) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<"all" | Pattern["category"]>("all");
  const [importantOnly, setImportantOnly] = useState(false);
  const bookmarks = useLiveQuery(() => getDb().bookmarks.toArray(), [], undefined);
  const importantKeys = useMemo(
    () => new Set((bookmarks ?? []).filter((item) => item.important === 1).map((item) => item.id)),
    [bookmarks],
  );
  const localizedPatterns = useMemo(
    () => patterns.map((pattern) => localizePattern(pattern, locale)),
    [patterns, locale],
  );
  const importantCount = localizedPatterns.filter((pattern) =>
    importantKeys.has(flagKey("pattern", pattern.id)),
  ).length;

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pattern of localizedPatterns) counts.set(pattern.category, (counts.get(pattern.category) ?? 0) + 1);
    return counts;
  }, [localizedPatterns]);

  const filtered = useMemo(() => {
    const rows: Array<{ pattern: Pattern; score: number; index: number }> = [];
    localizedPatterns.forEach((pattern, index) => {
      if (category !== "all" && pattern.category !== category) return;
      if (importantOnly && !importantKeys.has(flagKey("pattern", pattern.id))) return;
      const score = matchScore(
        [
          { text: `${pattern.name} ${pattern.ru}`, weight: 5 },
          { text: pattern.essence, weight: 3 },
          { text: `${pattern.problem} ${pattern.tags.join(" ")}`, weight: 2 },
          { text: pattern.whenToUse.join(" "), weight: 1.5 },
        ],
        deferredQuery,
      );
      if (score === 0) return;
      rows.push({ pattern, score, index });
    });
    const hasQuery = deferredQuery.trim().length > 0;
    rows.sort((a, b) => (hasQuery ? b.score - a.score : a.index - b.index));
    return rows.map((row) => row.pattern);
  }, [localizedPatterns, category, deferredQuery, importantOnly, importantKeys]);

  return (
    <div>
      <PageHeader
        kicker={t("Справочник")}
        title={t("Паттерны")}
        description={t(
          "Не список терминов для заучивания, а карточки «задача → решение → когда применять → когда не стоит». GoF-паттерны и прикладные архитектурные приёмы для frontend и backend.",
        )}
      />

      {localizedPatterns.length === 0 ? (
        <div className="card-flat px-6 py-12 text-center text-sm text-muted">
          {t("Справочник паттернов ещё наполняется.")}
        </div>
      ) : (
        <>
          <div className="card-flat p-4 sm:p-5">
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("Найти паттерн: Strategy, декоратор, circuit breaker, когда не нужен singleton…")}
                className="input !h-12 !rounded-xl !pl-11 !pr-11 text-[15px]"
                aria-label={t("Поиск по паттернам")}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-faint hover:bg-surface-2 hover:text-fg"
                  aria-label={t("Очистить поиск")}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <FilterChip
                active={category === "all"}
                onClick={() => setCategory("all")}
                label={t("Все")}
                count={localizedPatterns.length}
              />
              {CATEGORY_ORDER.map((item) => (
                <FilterChip
                  key={item}
                  active={category === item}
                  onClick={() => setCategory(item)}
                  label={t(CATEGORY_LABELS[item])}
                  count={categoryCounts.get(item) ?? 0}
                  color={CATEGORY_COLORS[item]}
                />
              ))}
              <FilterChip
                active={importantOnly}
                onClick={() => setImportantOnly((value) => !value)}
                label={importantOnly ? t("Только важные") : t("Важное")}
                count={importantCount}
                color="#c9971c"
              />
            </div>
          </div>

          <div className="mb-3 mt-5 flex items-center justify-between text-xs text-muted">
            <span>
              {filtered.length}{" "}
              {pluralize(locale, filtered.length, {
                ru: ["паттерн", "паттерна", "паттернов"],
                en: ["pattern", "patterns"],
              })}
            </span>
            <span className="hidden sm:inline">{t("Нажмите на карточку, чтобы раскрыть разбор и код")}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="card-flat px-6 py-12 text-center">
              <p className="font-semibold">{t("Ничего не нашлось")}</p>
              <p className="mt-1 text-sm text-muted">{t("Попробуйте другое название или сбросьте категорию.")}</p>
            </div>
          ) : (
            <div className="grid items-start gap-3 lg:grid-cols-2">
              {filtered.map((pattern) => (
                <PatternCard
                  key={pattern.id}
                  pattern={pattern}
                  important={importantKeys.has(flagKey("pattern", pattern.id))}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  color,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-fg bg-fg text-bg"
          : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
      )}
    >
      {color && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? "currentColor" : color }} />}
      {label}
      <span className={clsx("font-mono text-[10px]", active ? "opacity-70" : "text-faint")}>{count}</span>
    </button>
  );
}

function PatternCard({ pattern, important }: { pattern: Pattern; important: boolean }) {
  const t = useT();
  const color = CATEGORY_COLORS[pattern.category];
  return (
    <details className="reveal card-flat group overflow-hidden open:border-line-strong open:shadow-[var(--shadow-card)]">
      <summary className="flex cursor-pointer items-start gap-3.5 p-4 sm:p-5">
        <span
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold"
          style={{ color, backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)` }}
        >
          {pattern.name
            .split(" ")
            .slice(0, 2)
            .map((word) => word[0])
            .join("")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-fg group-hover:text-accent">{pattern.name}</span>
            <span className="text-sm text-muted">· {pattern.ru}</span>
            {important && <Star size={14} className="fill-warn text-warn" aria-label={t("Важное")} />}
          </span>
          <span className="mt-1.5 block text-sm leading-relaxed text-muted">{pattern.essence}</span>
          <span className="mt-2.5 flex flex-wrap gap-1.5">
            <span
              className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{ color, backgroundColor: `color-mix(in srgb, ${color} 11%, transparent)` }}
            >
              {t(CATEGORY_LABELS[pattern.category])}
            </span>
            {pattern.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-[11px] text-faint">
                #{tag}
              </span>
            ))}
          </span>
        </span>
        <ChevronDown size={18} className="reveal-chevron mt-1 shrink-0 text-faint" />
      </summary>

      <div className="border-t border-line px-4 pb-5 pt-5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lightbulb size={16} className="mt-0.5 shrink-0 text-accent" />
            <div>
              <p className="kicker mb-1">{t("Проблема")}</p>
              <p className="text-sm leading-relaxed">{pattern.problem}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/45 px-3.5 py-2.5">
          <p className="text-xs leading-relaxed text-muted">
            {t("Трудно даётся или хотите вернуться? Отметьте паттерн как важный — его можно отфильтровать.")}
          </p>
          <ImportantButton itemKey={flagKey("pattern", pattern.id)} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-good/20 bg-good-soft/40 p-3.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-good">
              <Wrench size={13} /> {t("Когда применять")}
            </p>
            <ul className="space-y-1.5">
              {pattern.whenToUse.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] leading-relaxed">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-good" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-bad/20 bg-bad-soft/35 p-3.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-bad">
              <ShieldAlert size={13} /> {t("Когда не стоит")}
            </p>
            <ul className="space-y-1.5">
              {pattern.whenNotToUse.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] leading-relaxed">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-bad" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-[var(--code-bg)] text-[var(--code-fg)]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-[10.5px] font-medium text-white/45">
            <span>{t("Пример")}</span>
            <span className="font-mono uppercase">{pattern.language}</span>
          </div>
          <pre className="thin-scroll overflow-x-auto p-4 font-mono text-[12px] leading-relaxed">
            <code>{pattern.code}</code>
          </pre>
        </div>

        {pattern.relatedIds && pattern.relatedIds.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            {t("Связанные:")} <span className="font-medium text-fg">{pattern.relatedIds.map((id) => id.replace(/-/g, " ")).join(", ")}</span>
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3">
          {pattern.sources.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-accent"
            >
              {source.title} ↗
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}
