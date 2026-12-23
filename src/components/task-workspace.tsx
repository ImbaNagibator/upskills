"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Code2,
  Eye,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import { ImportantButton } from "@/components/important-button";
import { Markdown } from "@/components/markdown";
import type { EditorLanguage } from "@/components/code-editor";
import { useI18n, useT } from "@/components/i18n-provider";
import type { Task } from "@/lib/content-schema";
import { localizeTask } from "@/lib/content-i18n";
import {
  buildPreviewDoc,
  runBrowserTask,
  runJsTask,
  runSqlTask,
  type RunResult,
  type SqlRunResult,
} from "@/lib/code-runner";
import {
  getDb,
  markTaskAttempt,
  saveTaskDraft,
} from "@/lib/db";
import { flagKey } from "@/lib/flags";

const CodeEditor = dynamic(() => import("./code-editor").then((module) => module.CodeEditor), {
  ssr: false,
  loading: () => <EditorLoading />,
});

function EditorLoading() {
  const t = useT();
  return (
    <div className="flex h-[300px] items-center justify-center rounded-xl border border-line bg-surface text-sm text-muted">
      {t("Загружаем редактор…")}
    </div>
  );
}

const KIND_LABELS: Record<Task["kind"], string> = {
  js: "JavaScript / TypeScript",
  browser: "DOM и браузер",
  react: "React",
  html: "HTML / CSS / Tailwind",
  sql: "PostgreSQL",
  manual: "Самопроверка",
};

function editorLanguage(task: Task): EditorLanguage {
  switch (task.kind) {
    case "react":
      return "jsx";
    case "sql":
      return "sql";
    case "html":
      return "html";
    default:
      return "js";
  }
}

function formatCell(value: unknown): string {
  if (value === null) return "NULL";
  if (value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function TaskWorkspace({ task: rawTask }: { task: Task }) {
  const { locale, t } = useI18n();
  const task = useMemo(() => localizeTask(rawTask, locale), [rawTask, locale]);
  const [code, setCode] = useState(task.starter);
  const [hydrated, setHydrated] = useState(false);
  const [solved, setSolved] = useState(false);
  const [running, setRunning] = useState(false);
  const [jsResult, setJsResult] = useState<RunResult | null>(null);
  const [sqlResult, setSqlResult] = useState<SqlRunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [outputTab, setOutputTab] = useState<"preview" | "tests">("preview");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [checked, setChecked] = useState<boolean[]>(() => (task.checklist ?? []).map(() => false));
  const [savedState, setSavedState] = useState<"idle" | "saving" | "saved">("idle");
  const lastSavedRef = useRef<string | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const progress = useLiveQuery(() => getDb().taskProgress.get(task.slug), [task.slug], undefined);

  // Загружаем черновик и статус из IndexedDB.
  useEffect(() => {
    let cancelled = false;
    getDb()
      .taskProgress.get(task.slug)
      .then((record) => {
        if (cancelled) return;
        const initial = record?.draft && record.draft.length > 0 ? record.draft : task.starter;
        setCode(initial);
        lastSavedRef.current = initial;
        setSolved(record?.status === "solved");
        if (record?.status === "solved") {
          setChecked((task.checklist ?? []).map(() => true));
        }
        setHydrated(true);
      })
      .catch(() => {
        if (!cancelled) {
          lastSavedRef.current = task.starter;
          setHydrated(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [task.slug, task.starter, task.checklist]);

  // Автосохранение черновика с задержкой.
  useEffect(() => {
    if (!hydrated || code === lastSavedRef.current) return;
    setSavedState("saving");
    const timer = window.setTimeout(() => {
      saveTaskDraft(task.slug, code)
        .then(() => {
          lastSavedRef.current = code;
          setSavedState("saved");
        })
        .catch(() => setSavedState("idle"));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [code, hydrated, task.slug]);

  // Живое превью для React / DOM / HTML.
  useEffect(() => {
    if (!hydrated) return;
    if (task.kind !== "react" && task.kind !== "browser" && task.kind !== "html") return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPreviewLoading(true);
      buildPreviewDoc({ kind: task.kind as "react" | "browser" | "html", userCode: code, fixture: task.fixture, locale })
        .then((result) => {
          if (cancelled) return;
          if (result.error) {
            setPreviewError(result.error);
            setPreviewLoading(false);
            return;
          }
          setPreviewError(null);
          setPreviewHtml(result.html);
          setPreviewLoading(false);
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setPreviewError(error instanceof Error ? error.message : t("Не удалось собрать превью"));
          setPreviewLoading(false);
        });
    }, task.kind === "html" ? 300 : 550);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, hydrated, locale, task.kind, task.fixture, t]);

  const hasPreview = task.kind === "react" || task.kind === "browser" || task.kind === "html";
  const hasTests = task.kind === "js" || task.kind === "react" || task.kind === "browser";
  const hasSql = task.kind === "sql";
  const hasChecklist = (task.kind === "html" || task.kind === "manual") && Boolean(task.checklist?.length);
  const canRun = hasTests || hasSql;

  const recordAttempt = useCallback(
    async (passed: boolean) => {
      await saveTaskDraft(task.slug, code);
      lastSavedRef.current = code;
      await markTaskAttempt(task.slug, passed);
      if (passed) setSolved(true);
    },
    [code, task.slug],
  );

  const run = useCallback(async () => {
    if (running || !canRun) return;
    setRunning(true);
    setRunError(null);
    setJsResult(null);
    setSqlResult(null);
    try {
      if (task.kind === "js" && task.tests) {
        const result = await runJsTask(code, task.tests, undefined, locale);
        setJsResult(result);
        await recordAttempt(result.passed);
      } else if ((task.kind === "react" || task.kind === "browser") && task.tests) {
        const result = await runBrowserTask({
          kind: task.kind,
          userCode: code,
          tests: task.tests,
          fixture: task.fixture,
          locale,
        });
        setJsResult(result);
        setOutputTab("tests");
        await recordAttempt(result.passed);
      } else if (task.kind === "sql") {
        const result = await runSqlTask({
          seed: task.seed ?? "",
          userSql: code,
          solutionSql: task.solution,
          ordered: Boolean(task.ordered),
          locale,
        });
        setSqlResult(result);
        await recordAttempt(result.passed);
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : t("Не удалось выполнить проверку"));
    } finally {
      setRunning(false);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    }
  }, [canRun, code, locale, recordAttempt, running, t, task]);

  // Ctrl/Cmd + Enter — запуск.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canRun) {
        event.preventDefault();
        void run();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canRun, run]);

  const resetCode = () => {
    if (!window.confirm(t("Вернуть стартовый код? Текущее решение в редакторе будет заменено."))) return;
    setCode(task.starter);
    setJsResult(null);
    setSqlResult(null);
    setRunError(null);
    setOutputTab("preview");
  };

  const markManualSolved = async () => {
    if (solved) return;
    await recordAttempt(true);
  };

  const jumpToResult = () => {
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const statusLabel = solved ? t("Решено") : progress ? t("В процессе") : t("Не начато");
  const currentResult = jsResult ?? (sqlResult ? null : null);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)]">
      {/* Left: statement */}
      <div className="min-w-0 space-y-4 self-start xl:sticky xl:top-6">
        <section className="card-flat p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="chip !border-accent/25 !bg-accent-soft !font-semibold !text-fg">
              <Code2 size={13} className="text-accent" /> {t(KIND_LABELS[task.kind])}
            </span>
            <span className="chip">{task.level}</span>
            {task.mustKnow && <span className="chip !bg-ink !text-ink-fg">{t("must know")}</span>}
            <span
              className={clsx(
                "ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                solved
                  ? "bg-good-soft text-good"
                  : progress
                    ? "bg-info-soft text-info"
                    : "bg-surface-2 text-muted",
              )}
            >
              {solved && <CheckCircle2 size={12} />}
              {statusLabel}
              {progress && progress.attempts > 0
                ? ` · ${t("попыток {count}", { count: progress.attempts })}`
                : ""}
            </span>
          </div>

          <div className="flex items-start gap-2 text-xs text-muted">
            <span>{t("≈ {minutes} мин", { minutes: task.estimatedMinutes })}</span>
            {task.topics.slice(0, 3).map((topic) => (
              <span key={topic} className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px]">
                {topic}
              </span>
            ))}
          </div>

          <div className="mt-4">
            <Markdown>{task.statement}</Markdown>
          </div>

          {task.hints.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <Lightbulb size={15} className="text-warn" /> {t("Подсказки")}
                </p>
                {hintCount < task.hints.length && (
                  <button
                    type="button"
                    onClick={() => setHintCount((count) => Math.min(task.hints.length, count + 1))}
                    className="btn btn-ghost btn-sm"
                  >
                    {hintCount === 0
                      ? t("Показать первую")
                      : t("Ещё подсказка ({current}/{total})", {
                          current: hintCount + 1,
                          total: task.hints.length,
                        })}
                  </button>
                )}
              </div>
              {hintCount > 0 && (
                <ol className="mt-3 space-y-2">
                  {task.hints.slice(0, hintCount).map((hint, index) => (
                    <li key={hint} className="flex items-start gap-2.5 rounded-xl bg-surface-2/70 px-3.5 py-2.5 text-sm leading-relaxed">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-bold text-muted">
                        {index + 1}
                      </span>
                      <span>{hint}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {hasChecklist && task.checklist && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold">
                <ListChecks size={15} className="text-accent" /> {t("Чек-лист для самопроверки")}
              </p>
              <ul className="space-y-2">
                {task.checklist.map((item, index) => (
                  <li key={item}>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl px-2 py-1.5 text-sm leading-relaxed transition-colors hover:bg-surface-2">
                      <input
                        type="checkbox"
                        checked={checked[index] ?? false}
                        onChange={(event) => {
                          const next = [...checked];
                          next[index] = event.target.checked;
                          setChecked(next);
                        }}
                        className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                      />
                      <span className={checked[index] ? "text-muted line-through" : ""}>{item}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => void markManualSolved()}
                disabled={solved || !checked.every(Boolean)}
                className="btn btn-primary btn-sm mt-3 w-full"
              >
                <CheckCircle2 size={15} />
                {solved ? t("Задача отмечена решённой") : t("Отметить решённой")}
              </button>
              {!checked.every(Boolean) && !solved && (
                <p className="mt-2 text-[11px] text-faint">
                  {t("Отметьте все пункты чек-листа, чтобы завершить задачу.")}
                </p>
              )}
            </div>
          )}
        </section>

        <section className="card-flat p-5 sm:p-6">
          <button
            type="button"
            onClick={() => setShowSolution((value) => !value)}
            className="flex w-full items-center justify-between gap-3 text-left"
            aria-expanded={showSolution}
          >
            <span>
              <span className="kicker mb-0.5 block">{t("После своей попытки")}</span>
              <span className="display text-lg font-bold">
                {showSolution ? t("Эталонное решение") : t("Показать эталонное решение")}
              </span>
            </span>
            <ChevronDown
              size={18}
              className={clsx("shrink-0 text-faint transition-transform", showSolution && "rotate-180")}
            />
          </button>
          {showSolution && (
            <div className="mt-4 border-t border-line pt-4">
              <pre className="thin-scroll overflow-x-auto rounded-xl border border-line bg-[var(--code-bg)] p-4 font-mono text-[12px] leading-relaxed text-[var(--code-fg)]">
                <code>{task.solution}</code>
              </pre>
              <div className="mt-4">
                <Markdown>{task.explanation}</Markdown>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right: workspace */}
      <div className="min-w-0 space-y-4">
        <section className="card overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/45 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Terminal size={15} className="text-accent" /> {t("Решение")}
            </span>
            <span className="hidden text-[11px] text-faint sm:inline">
              {hasSql ? t("PostgreSQL в браузере") : t("JS · запуск в изолированном worker")}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {hydrated && savedState !== "idle" && (
                <span className="hidden items-center gap-1 text-[11px] text-faint sm:inline-flex">
                  {savedState === "saving" ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                  {savedState === "saving" ? t("Сохраняем…") : t("Черновик сохранён")}
                </span>
              )}
              <ImportantButton itemKey={flagKey("task", task.slug)} compact />
              <button
                type="button"
                onClick={resetCode}
                className="btn btn-ghost btn-sm !px-2.5"
                title={t("Сбросить код")}
              >
                <RotateCcw size={14} /> <span className="hidden sm:inline">{t("Сбросить")}</span>
              </button>
              {hasPreview && (
                <button
                  type="button"
                  onClick={jumpToResult}
                  className="btn btn-ghost btn-sm !px-2.5"
                  title={t("К превью")}
                >
                  <Eye size={14} /> <span className="hidden sm:inline">{t("Превью")}</span>
                </button>
              )}
              {canRun && (
                <button
                  type="button"
                  onClick={() => void run()}
                  disabled={running || !hydrated}
                  className="btn btn-primary btn-sm"
                >
                  {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                  {running
                    ? hasSql
                      ? t("Выполняем…")
                      : t("Проверяем…")
                    : hasSql
                      ? t("Выполнить запрос")
                      : t("Запустить тесты")}
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {!hydrated ? (
              <div className="h-[300px] animate-pulse-soft rounded-xl bg-surface-2" />
            ) : (
              <CodeEditor
                value={code}
                onChange={setCode}
                language={editorLanguage(task)}
                height={task.kind === "html" || task.kind === "manual" ? "260px" : "300px"}
                ariaLabel={t("Редактор решения")}
              />
            )}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
              <span>
                {hasSql
                  ? t("Ctrl/⌘ + Enter — выполнить. Первый запуск загружает PostgreSQL WASM (несколько секунд).")
                  : canRun
                    ? t("Ctrl/⌘ + Enter — запустить тесты")
                    : t("Пишите решение и сверяйтесь с чек-листом и эталоном")}
              </span>
              {canRun && <span className="hidden sm:inline">{t("Черновик хранится в этом браузере")}</span>}
            </div>
          </div>
        </section>

        {/* Output area */}
        <section ref={resultRef} className="card overflow-hidden">
          {hasPreview && !hasTests && (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Eye size={15} className="text-accent" /> {t("Превью")}
                </span>
                {previewLoading && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
                    <Loader2 size={12} className="animate-spin" /> {t("обновляем…")}
                  </span>
                )}
              </div>
              <div className="p-3.5">
                <PreviewFrame html={previewHtml} error={previewError} title={t("Превью результата")} />
              </div>
            </>
          )}

          {(hasTests || hasSql) && (
            <>
              {hasTests && hasPreview && (
                <div className="flex gap-1 border-b border-line bg-surface-2/45 px-3 pt-3" role="tablist" aria-label={t("Результат выполнения")}>
                  <OutputTab active={outputTab === "preview"} onClick={() => setOutputTab("preview")}>
                    <Eye size={14} /> {t("Превью")}
                  </OutputTab>
                  <OutputTab active={outputTab === "tests"} onClick={() => setOutputTab("tests")}>
                    <ListChecks size={14} /> {t("Тесты")}
                    {currentResult && (
                      <span
                        className={clsx(
                          "ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          currentResult.passed ? "bg-good-soft text-good" : "bg-bad-soft text-bad",
                        )}
                      >
                        {currentResult.tests.filter((test) => test.passed).length}/{currentResult.tests.length}
                      </span>
                    )}
                  </OutputTab>
                </div>
              )}

              {hasTests && hasPreview && outputTab === "preview" && (
                <div className="p-3.5">
                  {previewLoading && (
                    <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] text-faint">
                      <Loader2 size={12} className="animate-spin" /> {t("обновляем превью…")}
                    </div>
                  )}
                  <PreviewFrame html={previewHtml} error={previewError} title={t("Превью компонента")} />
                </div>
              )}

              {(!hasPreview || outputTab === "tests") && (
                <div className="p-4 sm:p-5">
                  {hasTests ? (
                    <TestResults
                      result={jsResult}
                      running={running}
                      error={runError}
                      hasCode={Boolean(task.tests)}
                    />
                  ) : (
                    <SqlResults result={sqlResult} running={running} error={runError} />
                  )}
                </div>
              )}
            </>
          )}

          {!hasPreview && !hasTests && !hasSql && (
            <div className="p-4 sm:p-5">
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-line-strong px-4 py-5 text-sm leading-relaxed text-muted">
                <BookOpenCheck size={18} className="mt-0.5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-fg">{t("Задача без автопроверки")}</p>
                  <p className="mt-1">
                    {t(
                      "Напишите решение в редакторе, сверьтесь с чек-листом и откройте эталон слева. Когда будете довольны результатом, отметьте задачу решённой — она попадёт в прогресс и серию активности.",
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function OutputTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={clsx(
        "-mb-px inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 px-3.5 py-2 text-xs font-semibold transition-colors",
        active
          ? "border-line bg-surface text-fg"
          : "border-transparent text-muted hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function PreviewFrame({ html, error, title }: { html: string; error: string | null; title: string }) {
  const t = useT();
  if (error) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad-soft/60 px-4 py-3.5 text-sm leading-relaxed">
        <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" />
        <div>
          <p className="font-semibold">{t("Не удалось собрать превью")}</p>
          <pre className="mt-1 whitespace-pre-wrap font-mono text-[11.5px] text-muted">{error}</pre>
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      {html ? (
        <iframe
          title={title}
          srcDoc={html}
          sandbox="allow-scripts allow-forms"
          allow="focus-without-user-activation"
          className="block h-[300px] w-full border-0 bg-white sm:h-[320px]"
        />
      ) : (
        <div className="flex h-[300px] items-center justify-center gap-2 text-sm text-neutral-500">
          <Loader2 size={15} className="animate-spin" /> {t("Собираем превью…")}
        </div>
      )}
    </div>
  );
}

function TestResults({
  result,
  running,
  error,
  hasCode,
}: {
  result: RunResult | null;
  running: boolean;
  error: string | null;
  hasCode: boolean;
}) {
  const t = useT();
  if (running) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-10 text-center">
        <Loader2 size={22} className="animate-spin text-accent" />
        <p className="text-sm font-semibold">{t("Выполняем тесты…")}</p>
        <p className="max-w-sm text-xs text-muted">
          {t(
            "Первый запуск может занять пару секунд: загружается компилятор. Код выполняется изолированно и не имеет доступа к странице.",
          )}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad-soft/60 px-4 py-3.5 text-sm leading-relaxed">
        <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" />
        <span>{error}</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong px-4 py-9 text-center">
        <ListChecks size={22} className="text-faint" />
        <p className="text-sm font-semibold">{t("Тесты ещё не запускались")}</p>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          {hasCode
            ? t(
                "Нажмите «Запустить тесты» или Ctrl/⌘ + Enter. Результаты появятся здесь, а исходный код — во вкладке «Превью».",
              )
            : t("Для этой задачи тесты не заданы.")}
        </p>
      </div>
    );
  }

  const passedCount = result.tests.filter((test) => test.passed).length;
  const allPassed = result.passed;

  return (
    <div>
      <div
        className={clsx(
          "mb-3 flex items-start gap-2.5 rounded-xl border px-4 py-3.5",
          allPassed ? "border-good/25 bg-good-soft/60" : "border-bad/25 bg-bad-soft/50",
        )}
      >
        {allPassed ? (
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" />
        ) : (
          <XCircle size={18} className="mt-0.5 shrink-0 text-bad" />
        )}
        <div>
          <p className="text-sm font-bold">
            {allPassed ? t("Все тесты прошли — отличная работа.") : t("Есть над чем поработать.")}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {result.tests.length > 0
              ? t("Пройдено {passed} из {total} · {seconds} с", {
                  passed: passedCount,
                  total: result.tests.length,
                  seconds: (result.durationMs / 1000).toFixed(2),
                })
              : result.error ?? t("Проверьте синтаксис и условие задачи.")}
          </p>
        </div>
      </div>

      {result.error && !allPassed && (
        <div className="mb-3 rounded-xl border border-bad/25 bg-bad-soft/50 px-3.5 py-3 text-xs leading-relaxed">
          <pre className="whitespace-pre-wrap font-mono">{result.error}</pre>
        </div>
      )}

      {result.tests.length > 0 && (
        <ul className="space-y-2">
          {result.tests.map((test, index) => (
            <li
              key={`${test.name}-${index}`}
              className={clsx(
                "rounded-xl border px-3.5 py-3",
                test.passed ? "border-line bg-surface" : "border-bad/25 bg-bad-soft/35",
              )}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={clsx(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    test.passed ? "bg-good-soft text-good" : "bg-bad-soft text-bad",
                  )}
                >
                  {test.passed ? <Check size={13} strokeWidth={3} /> : <X size={13} strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug">{test.name}</p>
                  {test.error && (
                    <pre className="mt-1.5 whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-bad">
                      {test.error}
                    </pre>
                  )}
                </div>
                {typeof test.durationMs === "number" && (
                  <span className="shrink-0 font-mono text-[10px] text-faint">
                    {t("{ms} мс", { ms: test.durationMs })}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {result.logs && result.logs.length > 0 && (
        <details className="mt-3 rounded-xl border border-line bg-surface-2/50 px-3.5 py-2.5">
          <summary className="cursor-pointer text-xs font-semibold text-muted">
            {t("Вывод console ({count})", { count: result.logs.length })}
          </summary>
          <pre className="thin-scroll mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11.5px] leading-relaxed text-muted">
            {result.logs.join("\n")}
          </pre>
        </details>
      )}
    </div>
  );
}

function SqlResults({
  result,
  running,
  error,
}: {
  result: SqlRunResult | null;
  running: boolean;
  error: string | null;
}) {
  const t = useT();
  if (running) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-10 text-center">
        <Loader2 size={22} className="animate-spin text-accent" />
        <p className="text-sm font-semibold">{t("Выполняем запрос в PostgreSQL…")}</p>
        <p className="max-w-sm text-xs leading-relaxed text-muted">
          {t(
            "При первом запуске загружается настоящий PostgreSQL, скомпилированный в WebAssembly. Это может занять несколько секунд; дальше запросы идут быстрее.",
          )}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad-soft/60 px-4 py-3.5 text-sm leading-relaxed">
        <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" />
        <span>{error}</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong px-4 py-9 text-center">
        <Terminal size={22} className="text-faint" />
        <p className="text-sm font-semibold">{t("Запрос ещё не выполнялся")}</p>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          {t(
            "Напишите SQL-запрос и нажмите «Выполнить запрос». Он выполнится на настоящем PostgreSQL в вашем браузере, а результат сравним с эталонным.",
          )}
        </p>
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div>
        <div className="flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad-soft/55 px-4 py-3.5">
          <XCircle size={18} className="mt-0.5 shrink-0 text-bad" />
          <div>
            <p className="text-sm font-bold">{t("PostgreSQL вернул ошибку")}</p>
            <p className="mt-0.5 text-xs text-muted">
              {result.error ?? t("Проверьте синтаксис запроса.")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className={clsx(
          "mb-3 flex items-start gap-2.5 rounded-xl border px-4 py-3.5",
          result.passed ? "border-good/25 bg-good-soft/60" : "border-bad/25 bg-bad-soft/50",
        )}
      >
        {result.passed ? (
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" />
        ) : (
          <XCircle size={18} className="mt-0.5 shrink-0 text-bad" />
        )}
        <div>
          <p className="text-sm font-bold">
            {result.passed
              ? t("Запрос вернул ожидаемый результат.")
              : t("Результат пока не совпадает с эталонным.")}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {result.internalError
              ? result.internalError
              : result.passed
                ? result.ordered
                  ? t("{count} строк, порядок и значения совпали · {seconds} с", {
                      count: result.rowCount ?? 0,
                      seconds: ((result.durationMs ?? 0) / 1000).toFixed(2),
                    })
                  : t("{count} строк, состав и значения совпали · {seconds} с", {
                      count: result.rowCount ?? 0,
                      seconds: ((result.durationMs ?? 0) / 1000).toFixed(2),
                    })
                : result.ordered
                  ? t(
                      "Ваш запрос вернул {count} строк, ожидается {expected}. Сравните колонки, значения и порядок строк.",
                      {
                        count: result.rowCount ?? 0,
                        expected: result.expectedRowCount ?? "—",
                      },
                    )
                  : t(
                      "Ваш запрос вернул {count} строк, ожидается {expected}. Сравните колонки, значения и состав строк.",
                      {
                        count: result.rowCount ?? 0,
                        expected: result.expectedRowCount ?? "—",
                      },
                    )}
          </p>
        </div>
      </div>

      {result.rows && result.columns && result.columns.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">
            {t("Результат вашего запроса")}
            {result.truncated ? ` ${t("(показаны первые 200 строк)")}` : ""}
          </p>
          {result.rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-muted">
              {t("Запрос не вернул строк.")}
            </div>
          ) : (
            <div className="thin-scroll max-h-[340px] overflow-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-surface-2">
                  <tr>
                    {result.columns.map((column) => (
                      <th key={column} className="whitespace-nowrap border-b border-line px-3 py-2 font-mono text-[11px] font-bold">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-line/70 last:border-b-0">
                      {result.columns?.map((column) => (
                        <td key={column} className="max-w-[260px] truncate whitespace-nowrap px-3 py-2 font-mono text-[11.5px]">
                          {row[column] === null ? (
                            <span className="italic text-faint">NULL</span>
                          ) : (
                            formatCell(row[column])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
