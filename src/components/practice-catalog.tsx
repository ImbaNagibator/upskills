"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Code2,
  Database,
  FileCode2,
  Layers,
  ListChecks,
  Search,
  Star,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import type { Task } from "@/lib/content-schema";
import { localizeTask } from "@/lib/content-i18n";
import { getDb } from "@/lib/db";
import { flagKey } from "@/lib/flags";
import { pluralize } from "@/lib/i18n";
import { matchScore, normalizeSearch } from "@/lib/search";

const KIND_LABELS: Record<Task["kind"], string> = {
  js: "JS / TS",
  browser: "DOM",
  react: "React",
  html: "HTML / Tailwind",
  sql: "SQL",
  manual: "Самопроверка",
};

const KIND_COLORS: Record<Task["kind"], string> = {
  js: "#e2b23c",
  browser: "#2fb7a5",
  react: "#27b3d1",
  html: "#16a8c7",
  sql: "#d65f92",
  manual: "#ee8a44",
};

const KIND_ICONS: Record<Task["kind"], typeof Code2> = {
  js: Code2,
  browser: Layers,
  react: Code2,
  html: FileCode2,
  sql: Database,
  manual: ListChecks,
};

const KIND_ORDER: Task["kind"][] = ["js", "browser", "react", "html", "sql", "manual"];

export function PracticeCatalog({ tasks }: { tasks: Task[] }) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | Task["kind"]>("all");
  const [status, setStatus] = useState<"all" | "todo" | "solved">("all");
  const [importantOnly, setImportantOnly] = useState(false);
  const progress = useLiveQuery(() => getDb().taskProgress.toArray(), [], undefined);
  const bookmarks = useLiveQuery(() => getDb().bookmarks.toArray(), [], undefined);
  const progressMap = useMemo(() => new Map((progress ?? []).map((item) => [item.id, item])), [progress]);
  const importantKeys = useMemo(
    () => new Set((bookmarks ?? []).filter((item) => item.important === 1).map((item) => item.id)),
    [bookmarks],
  );
  const localizedTasks = useMemo(
    () => tasks.map((task) => localizeTask(task, locale)),
    [tasks, locale],
  );

  const counts = useMemo(() => {
    const byKind = new Map<string, number>();
    for (const task of localizedTasks) byKind.set(task.kind, (byKind.get(task.kind) ?? 0) + 1);
    return byKind;
  }, [localizedTasks]);

  const solvedTotal = (progress ?? []).filter((item) => item.status === "solved").length;

  const filtered = useMemo(() => {
    const rows: Array<{ task: Task; score: number; index: number }> = [];
    const normalizedQuery = normalizeSearch(query);
    localizedTasks.forEach((task, index) => {
      if (kind !== "all" && task.kind !== kind) return;
      const isSolved = progressMap.get(task.slug)?.status === "solved";
      if (status === "solved" && !isSolved) return;
      if (status === "todo" && isSolved) return;
      if (importantOnly && !importantKeys.has(flagKey("task", task.slug))) return;
      const score = matchScore(
        [
          { text: task.title, weight: 5 },
          { text: task.summary, weight: 3 },
          { text: task.topics.join(" ") + " " + task.tags.join(" "), weight: 2 },
        ],
        normalizedQuery,
      );
      if (score === 0) return;
      rows.push({ task, score, index });
    });
    const hasQuery = normalizedQuery.length > 0;
    rows.sort((a, b) => (hasQuery ? b.score - a.score : a.index - b.index));
    return rows.map((row) => row.task);
  }, [localizedTasks, kind, status, query, progressMap, importantOnly, importantKeys]);

  return (
    <div>
      <PageHeader
        kicker={t("Практика")}
        title={t("Задачи для собеседования")}
        description={t(
          "Короткие задачи, которые просят на технических интервью: написать утилиту, разобраться с асинхронностью, собрать компонент или запрос. JS, React и SQL проверяются автоматически, HTML и Node — по чек-листу.",
        )}
        action={
          <div className="rounded-xl border border-line bg-surface px-4 py-2.5 text-center">
            <p className="display text-2xl font-bold leading-none">
              {progress === undefined ? "—" : solvedTotal}
              <span className="text-base font-medium text-faint"> / {localizedTasks.length}</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">{t("задач решено")}</p>
          </div>
        }
      />

      <div className="card-flat p-4 sm:p-5">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Поиск задач: debounce, EventEmitter, SQL JOIN, модальное окно…")}
            className="input !h-12 !rounded-xl !pl-11 !pr-11 text-[15px]"
            aria-label={t("Поиск по задачам")}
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
          <FilterChip active={kind === "all"} onClick={() => setKind("all")} label={t("Все")} count={localizedTasks.length} />
          {KIND_ORDER.map((item) => {
            const Icon = KIND_ICONS[item];
            return (
              <FilterChip
                key={item}
                active={kind === item}
                onClick={() => setKind(item)}
                label={t(KIND_LABELS[item])}
                count={counts.get(item) ?? 0}
                color={KIND_COLORS[item]}
                icon={<Icon size={13} />}
              />
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                ["all", "Все"],
                ["todo", "К решению"],
                ["solved", "Решённые"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                aria-pressed={status === value}
                className={clsx(
                  "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  status === value ? "bg-ink text-ink-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                {t(label)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setImportantOnly((value) => !value)}
              aria-pressed={importantOnly}
              className={clsx(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                importantOnly
                  ? "bg-warn-soft text-fg"
                  : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Star size={13} className={importantOnly ? "fill-warn text-warn" : ""} />
              {t("Важное")}
            </button>
          </div>
          <span className="text-xs text-muted">
            {filtered.length}{" "}
            {pluralize(locale, filtered.length, {
              ru: ["задача", "задачи", "задач"],
              en: ["task", "tasks"],
            })}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-flat mt-4 px-6 py-12 text-center">
          <p className="font-semibold">
            {localizedTasks.length === 0 ? t("Задачи ещё добавляются") : t("Ничего не нашлось")}
          </p>
          <p className="mt-1 text-sm text-muted">
            {localizedTasks.length === 0
              ? t("Сборка пока без практических задач.")
              : t("Попробуйте изменить запрос или сбросить фильтры.")}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid items-start gap-3 md:grid-cols-2">
          {filtered.map((task) => {
            const record = progressMap.get(task.slug);
            const isSolved = record?.status === "solved";
            const isImportant = importantKeys.has(flagKey("task", task.slug));
            const Icon = KIND_ICONS[task.kind];
            return (
              <Link
                key={task.slug}
                href={`/practice/${task.slug}/`}
                className="card-flat group flex h-full flex-col p-4 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-card)] sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      color: KIND_COLORS[task.kind],
                      backgroundColor: `color-mix(in srgb, ${KIND_COLORS[task.kind]} 13%, transparent)`,
                    }}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted">
                      <span style={{ color: KIND_COLORS[task.kind] }}>{t(KIND_LABELS[task.kind])}</span>
                      <span className="text-faint">·</span>
                      <span className="uppercase tracking-wide">{task.level}</span>
                      <span className="text-faint">·</span>
                      <span>{t("≈ {minutes} мин", { minutes: task.estimatedMinutes })}</span>
                    </div>
                    <h2 className="mt-1 text-[16px] font-semibold leading-snug text-fg transition-colors group-hover:text-accent">
                      {task.title}
                    </h2>
                  </div>
                  {isImportant && (
                    <Star size={16} className="mt-1 shrink-0 fill-warn text-warn" aria-label={t("Важное")} />
                  )}
                  {isSolved ? (
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-good" aria-label={t("Решено")} />
                  ) : (
                    <Circle size={17} className="mt-1 shrink-0 text-line-strong" aria-hidden />
                  )}
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{task.summary}</p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {task.topics.slice(0, 3).map((topic) => (
                      <span key={topic} className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] text-muted">
                        {topic}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent">
                    {isSolved ? t("Повторить") : record ? t("Продолжить") : t("Решать")}
                    <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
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
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  color?: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active ? "border-fg bg-fg text-bg" : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
      )}
    >
      {icon && <span style={{ color: active ? "currentColor" : color }}>{icon}</span>}
      {label}
      <span className={clsx("font-mono text-[10px]", active ? "opacity-70" : "text-faint")}>{count}</span>
    </button>
  );
}
