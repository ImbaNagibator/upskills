"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  Eye,
  Headphones,
  Languages,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Volume2,
  X,
} from "lucide-react";
import { PageHeader, ProgressBar } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import { ImportantButton } from "@/components/important-button";
import { withBase } from "@/lib/base-path";
import { localizePhrase, localizeVocab } from "@/lib/content-i18n";
import type { PhraseEntry, VocabEntry } from "@/lib/content-schema";
import { getDb, reviewEnglish } from "@/lib/db";
import { pluralize, translate, type Locale } from "@/lib/i18n";
import { shuffle } from "@/lib/shuffle";
import type { AnswerResult } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type EnglishData = { vocabulary: VocabEntry[]; phrases: PhraseEntry[] };

type EnglishItem = {
  progressId: string;
  id: string;
  kind: "vocab" | "phrase";
  english: string;
  translation: string;
  example: string;
  exampleTranslation: string;
  category: string;
  level: string;
  partOfSpeech?: string;
  definition?: string;
  context?: string;
};

type DeckFilter = "vocab" | "phrase" | "all";
type Direction = "en-ru" | "ru-en";
type Phase = "setup" | "session" | "done";

const GRADE_META: Array<{
  result: AnswerResult;
  shortLabel: string;
  icon: typeof X;
  className: string;
}> = [
  {
    result: "dont",
    shortLabel: "Не знаю",
    icon: X,
    className: "border-bad/25 bg-bad-soft/70 text-bad hover:bg-bad-soft",
  },
  {
    result: "again",
    shortLabel: "Повторить",
    icon: RotateCcw,
    className: "border-warn/25 bg-warn-soft/70 text-warn hover:bg-warn-soft",
  },
  {
    result: "know",
    shortLabel: "Знаю",
    icon: Check,
    className: "border-good/30 bg-good-soft text-good hover:bg-good-soft/80",
  },
];

function toItems(data: EnglishData, locale: Locale): EnglishItem[] {
  return [
    ...data.vocabulary.map((word) => {
      const entry = localizeVocab(word, locale);
      return {
        progressId: `vocab:${entry.id}`,
        id: entry.id,
        kind: "vocab" as const,
        english: entry.term,
        translation: entry.translation,
        example: entry.example,
        exampleTranslation: entry.exampleTranslation,
        category: entry.category,
        level: entry.level,
        partOfSpeech: entry.partOfSpeech,
        definition: entry.definition,
      };
    }),
    ...data.phrases.map((raw) => {
      const phrase = localizePhrase(raw, locale);
      return {
        progressId: `phrase:${phrase.id}`,
        id: phrase.id,
        kind: "phrase" as const,
        english: phrase.phrase,
        // В английском режиме Russian-переводы фраз скрываются: тренажёр остаётся monolingual.
        translation: locale === "ru" ? phrase.translation : "",
        example: phrase.example,
        exampleTranslation: locale === "ru" ? phrase.exampleTranslation : "",
        category: phrase.category,
        level: phrase.level,
        context: phrase.context,
      };
    }),
  ];
}

const PHRASE_CATEGORY_LABELS: Record<string, string> = {
  interview: "Собеседование",
  clarification: "Уточнение",
  explaining: "Объяснение",
  standup: "Дейлик",
  "code-review": "Code review",
  smalltalk: "Small talk",
};

function subscribeSpeechAvailability(): () => void {
  return () => {};
}

function getSpeechSnapshot(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function getSpeechServerSnapshot(): boolean {
  return false;
}

function categoryLabel(item: EnglishItem, locale: Locale): string {
  if (item.kind === "phrase") {
    return translate(locale, PHRASE_CATEGORY_LABELS[item.category] ?? item.category);
  }
  return item.category;
}

export function EnglishTrainer() {
  const { locale, t } = useI18n();
  const searchParams = useSearchParams();
  const deckParam = searchParams.get("deck");
  const initialDeck: DeckFilter = deckParam === "phrase" || deckParam === "all" ? deckParam : "vocab";

  const [data, setData] = useState<EnglishData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deck, setDeck] = useState<DeckFilter>(initialDeck);
  const [category, setCategory] = useState<string>("all");
  const [direction, setDirection] = useState<Direction>("en-ru");
  const [importantOnly, setImportantOnly] = useState(false);
  const [phase, setPhase] = useState<Phase>("setup");
  const [queue, setQueue] = useState<EnglishItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Array<{ item: EnglishItem; result: AnswerResult }>>([]);
  const [pending, setPending] = useState<AnswerResult | null>(null);
  const answerRef = useRef<HTMLDivElement | null>(null);
  const now = useNow();
  const speechAvailable = useSyncExternalStore(
    subscribeSpeechAvailability,
    getSpeechSnapshot,
    getSpeechServerSnapshot,
  );

  const progress = useLiveQuery(() => getDb().englishProgress.toArray(), [], undefined);
  const bookmarks = useLiveQuery(() => getDb().bookmarks.toArray(), [], undefined);

  useEffect(() => {
    let cancelled = false;
    fetch(withBase("/data/english.json"))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<EnglishData>;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Ошибка загрузки");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const allItems = useMemo(() => (data ? toItems(data, locale) : []), [data, locale]);
  const progressMap = useMemo(
    () => new Map((progress ?? []).map((item) => [item.id, item])),
    [progress],
  );
  const importantKeys = useMemo(
    () => new Set((bookmarks ?? []).filter((item) => item.important === 1).map((item) => item.id)),
    [bookmarks],
  );

  const deckItems = useMemo(
    () => allItems.filter((item) => deck === "all" || item.kind === deck),
    [allItems, deck],
  );
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of deckItems) {
      const value = item.category;
      const label = categoryLabel(item, locale);
      if (!seen.has(value)) seen.set(value, label);
    }
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [deckItems, locale]);
  const effectiveCategory = categories.some((item) => item.value === category) ? category : "all";

  const filtered = useMemo(
    () =>
      deckItems.filter(
        (item) =>
          (effectiveCategory === "all" || item.category === effectiveCategory) &&
          (!importantOnly || importantKeys.has(item.progressId)),
      ),
    [deckItems, effectiveCategory, importantOnly, importantKeys],
  );

  const dueItems = useMemo(
    () =>
      now
        ? filtered
            .map((item) => ({ item, record: progressMap.get(item.progressId) }))
            .filter(({ record }) => record && record.dueAt <= now)
            .sort((a, b) => (a.record?.dueAt ?? 0) - (b.record?.dueAt ?? 0))
            .map(({ item }) => item)
        : [],
    [filtered, progressMap, now],
  );
  const unseenItems = useMemo(
    () => filtered.filter((item) => !progressMap.has(item.progressId)),
    [filtered, progressMap],
  );

  const loading = !now || !data || progress === undefined || bookmarks === undefined;
  const plannedDue = Math.min(dueItems.length, 20);
  const plannedNew = Math.min(unseenItems.length, 10);
  const randomCount = Math.min(filtered.length, 20);

  const speak = useCallback((text: string, rate = 0.92) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    const voices = synth.getVoices();
    const englishVoice =
      voices.find((voice) => voice.lang === "en-US") ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
    if (englishVoice) utterance.voice = englishVoice;
    synth.speak(utterance);
  }, []);

  const startQueue = useCallback((items: EnglishItem[]) => {
    if (items.length === 0) return;
    setQueue(items);
    setCurrentIndex(0);
    setRevealed(false);
    setResults([]);
    setPending(null);
    setPhase("session");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const current = queue[currentIndex];

  const reveal = useCallback(() => {
    setRevealed(true);
    window.setTimeout(() => {
      answerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }, []);

  const grade = useCallback(
    async (result: AnswerResult) => {
      if (!current || pending !== null) return;
      setPending(result);
      try {
        await reviewEnglish(current.progressId, current.kind, result);
        setResults((previous) => [...previous, { item: current, result }]);
        if (currentIndex + 1 >= queue.length) {
          setPhase("done");
          window.scrollTo({ top: 0, behavior: "auto" });
        } else {
          setCurrentIndex((index) => index + 1);
          setRevealed(false);
          if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      } finally {
        setPending(null);
      }
    },
    [current, currentIndex, pending, queue.length],
  );

  useEffect(() => {
    if (phase !== "session") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }
      if (!revealed) {
        if (event.key === " " || event.key === "Enter") {
          if (target && ["BUTTON", "A", "SUMMARY"].includes(target.tagName)) return;
          event.preventDefault();
          reveal();
        }
        return;
      }
      const map: Record<string, AnswerResult> = { "1": "dont", "2": "again", "3": "know" };
      const result = map[event.key];
      if (result) {
        event.preventDefault();
        void grade(result);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, revealed, reveal, grade]);

  const resetToSetup = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPhase("setup");
    setQueue([]);
    setResults([]);
    setRevealed(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  if (loadError) {
    return (
      <div className="card-flat mx-auto max-w-xl p-8 text-center">
        <CircleAlert className="mx-auto mb-3 text-bad" />
        <h1 className="display text-xl font-bold">{t("Не удалось загрузить материалы")}</h1>
        <p className="mt-2 text-sm text-muted">{t(loadError)}</p>
        <button type="button" className="btn btn-secondary mt-4" onClick={() => window.location.reload()}>
          {t("Попробовать снова")}
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader kicker="English for IT" title={t("Тренировка английского")} />
        <div className="h-[300px] animate-pulse-soft rounded-2xl bg-surface-2" />
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader
          kicker="English for IT"
          title={t("Тренировка английского")}
          description={t(
            "Карточки для активного припоминания: сначала вспомните перевод или английскую фразу, затем проверьте себя. Озвучка помогает сразу ставить произношение и запоминать фразы на слух.",
          )}
        />

        <div className="card p-5 sm:p-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <p className="kicker mb-2">{t("Колода")}</p>
              <div className="inline-flex w-full rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label={t("Колода")}>
                {(
                  [
                    ["vocab", t("Слова")],
                    ["phrase", t("Фразы")],
                    ["all", t("Всё")],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setDeck(value);
                      setCategory("all");
                    }}
                    aria-pressed={deck === value}
                    className={clsx(
                      "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                      deck === value ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="english-category" className="kicker mb-2 block">
                {t("Категория")}
              </label>
              <select
                id="english-category"
                value={effectiveCategory}
                onChange={(event) => setCategory(event.target.value)}
                className="input !h-[42px] !py-2 !text-sm font-semibold"
              >
                <option value="all">{t("Все категории")}</option>
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="kicker mb-2">{t("Направление")}</p>
              <div className="inline-flex w-full rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label={t("Направление перевода")}>
                {(
                  [
                    ["en-ru", "EN → RU"],
                    ["ru-en", "RU → EN"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDirection(value)}
                    aria-pressed={direction === value}
                    className={clsx(
                      "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                      direction === value ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={plannedDue === 0}
              onClick={() => startQueue(dueItems.slice(0, 20))}
              className="rounded-2xl border border-line bg-surface p-5 text-left transition-all hover:border-accent/50 hover:shadow-[var(--shadow-card)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <RotateCcw size={18} />
                </span>
                <span className="display text-4xl font-bold">{plannedDue}</span>
              </div>
              <h2 className="display mt-4 text-xl font-bold">{t("Повторить")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {dueItems.length === 0
                  ? t("Сейчас нет карточек к повторению. Можно взять новые или пройти колоду заново.")
                  : t("Карточек к повторению: {count}. Возьмём до 20.", { count: dueItems.length })}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                {t("Начать повторение")} <ArrowRight size={15} />
              </span>
            </button>

            <button
              type="button"
              disabled={plannedNew === 0}
              onClick={() => startQueue(shuffle(unseenItems).slice(0, 10))}
              className="rounded-2xl border border-line bg-surface p-5 text-left transition-all hover:border-accent/50 hover:shadow-[var(--shadow-card)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-fg">
                  <Sparkles size={18} className="text-[#8a6de0]" />
                </span>
                <span className="display text-4xl font-bold">{plannedNew}</span>
              </div>
              <h2 className="display mt-4 text-xl font-bold">{t("Новые карточки")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {unseenItems.length === 0
                  ? t("В этой выборке всё уже начато — отличная работа.")
                  : t("Ещё не начато: {count}. Возьмём до 10 случайных, чтобы не перегружаться.", {
                      count: unseenItems.length,
                    })}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                {t("Учить новое")} <ArrowRight size={15} />
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-line bg-surface-2/50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs leading-relaxed text-muted">
              {t("В выборке:")} <b className="text-fg">{filtered.length}</b>{" "}
              {pluralize(locale, filtered.length, {
                ru: ["карточка", "карточки", "карточек"],
                en: ["card", "cards"],
              })}{" "}
              · {t("к повтору")} <b className="text-fg">{dueItems.length}</b> · {t("новых")}{" "}
              <b className="text-fg">{unseenItems.length}</b>
              {" · "}
              {locale === "en"
                ? direction === "en-ru"
                  ? t("значение по-английски")
                  : t("термин по-английски")
                : direction === "en-ru"
                  ? t("перевод на русский")
                  : t("перевод на английский")}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setImportantOnly((value) => !value)}
                aria-pressed={importantOnly}
                className={clsx(
                  "btn btn-sm shrink-0",
                  importantOnly ? "!border-warn/45 !bg-warn-soft !text-fg" : "btn-secondary",
                )}
                title={t("Оставить только карточки, отмеченные как важные")}
              >
                <Star size={14} className={importantOnly ? "fill-warn text-warn" : ""} />
                {t("Только важное")}
              </button>
              <button
                type="button"
                disabled={randomCount === 0}
                onClick={() => startQueue(shuffle(filtered).slice(0, 20))}
                className="btn btn-secondary btn-sm shrink-0"
              >
                <Shuffle size={14} /> {t("Случайные {count}", { count: randomCount })}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 size={13} className="text-accent" />{" "}
              {speechAvailable
                ? t("Озвучка доступна в тренировке")
                : t("Озвучка недоступна в этом браузере")}
            </span>
            <span>{t("Space — показать ответ · 1 / 2 / 3 — оценка")}</span>
            <Link href="/english/" className="ml-auto font-semibold text-accent hover:underline">
              ← English for IT
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const know = results.filter((item) => item.result === "know").length;
    const again = results.filter((item) => item.result === "again").length;
    const dont = results.filter((item) => item.result === "dont").length;
    const total = results.length;
    const pct = total > 0 ? Math.round((know / total) * 100) : 0;
    const weak = results.filter((item) => item.result !== "know");

    return (
      <div className="mx-auto max-w-3xl">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-50"
            style={{ background: "radial-gradient(circle, #a98cf0, transparent 68%)" }}
          />
          <div className="relative">
            <p className="kicker mb-2">{t("Тренировка завершена")}</p>
            <h1 className="display text-3xl font-bold leading-tight sm:text-4xl">
              {pct >= 80
                ? t("Отличный словарный запас.")
                : pct >= 50
                  ? t("Хороший темп.")
                  : t("Повторение — мать учения.")}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {total}{" "}
              {pluralize(locale, total, {
                ru: ["карточка", "карточки", "карточек"],
                en: ["card", "cards"],
              })}{" "}
              · {t("уверенно {pct}%", { pct })}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <SummaryStat label={t("Знаю")} value={know} tone="good" />
              <SummaryStat label={t("Повторить")} value={again} tone="warn" />
              <SummaryStat label={t("Не знаю")} value={dont} tone="bad" />
            </div>

            <div className="mt-5">
              <ProgressBar value={pct} />
            </div>

            {weak.length > 0 && (
              <div className="mt-6">
                <h2 className="kicker mb-2.5">{t("Стоит повторить")}</h2>
                <ul className="space-y-2">
                  {weak.map(({ item, result }) => (
                    <li key={item.progressId} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-3.5 py-3">
                      <span
                        className={clsx(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          result === "dont" ? "bg-bad" : "bg-warn",
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{item.english}</p>
                        {item.translation && (
                          <p className="text-xs text-muted">{item.translation}</p>
                        )}
                      </div>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() => speak(item.english)}
                          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-accent"
                          aria-label={t("Произнести: {term}", { term: item.english })}
                        >
                          <Volume2 size={15} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-2.5">
              <button type="button" className="btn btn-primary btn-lg" onClick={resetToSetup}>
                <RotateCcw size={16} /> {t("Ещё тренировка")}
              </button>
              <Link href="/english/" className="btn btn-secondary btn-lg">
                <Languages size={16} /> English for IT
              </Link>
              <Link href="/" className="btn btn-ghost btn-lg">
                {t("На главную")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const promptEnglish =
    direction === "en-ru" || (locale === "en" && current.kind === "phrase");
  const promptText = promptEnglish ? current.english : current.translation;
  const answerText = promptEnglish ? current.translation : current.english;
  const progressPct = queue.length > 0 ? ((currentIndex + (revealed ? 0.5 : 0)) / queue.length) * 100 : 0;
  const exampleTranslation =
    current.exampleTranslation && current.exampleTranslation !== current.example
      ? current.exampleTranslation
      : null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button type="button" onClick={resetToSetup} className="btn btn-ghost btn-sm !px-2">
          <ArrowLeft size={15} /> {t("Выйти")}
        </button>
        <div className="flex flex-1 items-center gap-3 sm:max-w-sm">
          <ProgressBar value={progressPct} className="flex-1" />
          <span className="shrink-0 font-mono text-xs text-muted">
            {currentIndex + 1} / {queue.length}
          </span>
        </div>
        <span className="hidden text-xs text-muted sm:inline">
          {revealed ? t("1 / 2 / 3 — оценка") : t("Space — показать ответ")}
        </span>
      </div>

      <article className="card overflow-hidden">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{
                color: current.kind === "vocab" ? "#8a6de0" : "#1f8f80",
                backgroundColor: current.kind === "vocab" ? "color-mix(in srgb, #a98cf0 14%, transparent)" : "color-mix(in srgb, #2fb7a5 14%, transparent)",
              }}
            >
              {current.kind === "vocab" ? <BookOpen size={13} /> : <Headphones size={13} />}
              {current.kind === "vocab" ? t("Слово") : t("Фраза")}
            </span>
            <span className="chip">{categoryLabel(current, locale)}</span>
            <span className="chip">{current.level}</span>
            <span className="ml-auto text-[11px] text-faint">
              {promptEnglish ? t("Переведите на русский") : t("Скажите по-английски")}
            </span>
            <ImportantButton itemKey={current.progressId} compact />
          </div>

          <div className="mt-6 text-center">
            <p className="kicker mb-3">
              {promptEnglish || locale === "en" ? t("English") : t("Русский")}
            </p>
            <h1
              className={clsx(
                "display font-bold leading-[1.15] text-fg",
                promptEnglish ? "text-[30px] sm:text-[42px]" : "text-[28px] sm:text-[38px]",
              )}
            >
              {promptText}
            </h1>
            {promptEnglish && current.partOfSpeech && !revealed && (
              <p className="mt-2 text-xs italic text-faint">{current.partOfSpeech}</p>
            )}
            {promptEnglish && speechAvailable && !revealed && (
              <button
                type="button"
                onClick={() => speak(current.english)}
                className="btn btn-secondary btn-sm mt-5"
              >
                <Volume2 size={15} /> {t("Произнести")}
              </button>
            )}
          </div>

          {!revealed && (
            <div className="mt-7 flex flex-col items-center gap-3 border-t border-line pt-5">
              <p className="max-w-md text-center text-sm leading-relaxed text-muted">
                {t(
                  promptEnglish
                    ? "Вспомните перевод и пример употребления. Затем проверьте себя."
                    : "Вспомните, как это звучит по-английски. Не бойтесь ошибиться в артикле — главное вспомнить фразу.",
                )}
              </p>
              <button type="button" onClick={reveal} className="btn btn-primary btn-lg">
                <Eye size={17} /> {t("Показать ответ")}
              </button>
            </div>
          )}
        </div>

        {revealed && (
          <div ref={answerRef} className="scroll-mt-20 border-t border-line bg-surface-2/35 p-5 sm:p-7">
            {locale === "en" && current.kind === "phrase" ? (
              current.context ? (
                <div className="rounded-2xl border border-accent/20 bg-accent-soft/60 px-4 py-4">
                  <p className="kicker mb-1.5">{t("Контекст")}</p>
                  <p className="text-sm leading-relaxed text-fg">{current.context}</p>
                </div>
              ) : null
            ) : (
              <div className="rounded-2xl border border-accent/20 bg-accent-soft/60 px-4 py-4">
                <p className="kicker mb-1.5">{promptEnglish ? t("Перевод") : t("English")}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="display flex-1 text-[22px] font-bold leading-snug text-fg sm:text-[26px]">
                    {answerText}
                  </p>
                  {speechAvailable && (
                    <button
                      type="button"
                      onClick={() => speak(current.english)}
                      className="btn btn-secondary btn-sm !h-9 !w-9 !p-0"
                      title={t("Произнести")}
                      aria-label={t("Произнести: {term}", { term: current.english })}
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </div>
                {current.kind === "vocab" &&
                  current.definition &&
                  current.definition !== current.translation && (
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">
                      <span className="font-semibold text-fg">{current.partOfSpeech}:</span>{" "}
                      {current.definition}
                    </p>
                  )}
                {current.kind === "phrase" && current.context && (
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{current.context}</p>
                )}
              </div>
            )}

            <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="kicker">{t("Пример")}</p>
                {speechAvailable && (
                  <button
                    type="button"
                    onClick={() => speak(current.example, 0.9)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-accent"
                  >
                    <Volume2 size={13} /> {t("Прослушать пример")}
                  </button>
                )}
              </div>
              <p className="text-[15px] font-medium leading-relaxed text-fg">{current.example}</p>
              {exampleTranslation && (
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{exampleTranslation}</p>
              )}
            </div>
          </div>
        )}
      </article>

      {revealed && (
        <div className="sticky bottom-[74px] z-30 mt-4 rounded-2xl border border-line bg-surface/95 p-3 shadow-[var(--shadow-card)] backdrop-blur-md lg:bottom-4">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-muted">{t("Насколько легко вы вспомнили?")}</p>
            <span className="hidden text-[11px] text-faint sm:inline">{t("клавиши 1 · 2 · 3")}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {GRADE_META.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.result}
                  type="button"
                  disabled={pending !== null}
                  onClick={() => void grade(option.result)}
                  className={clsx(
                    "flex items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm font-bold transition-colors disabled:opacity-60 sm:px-4",
                    option.className,
                  )}
                >
                  <Icon size={16} strokeWidth={2.4} className="shrink-0" />
                  {t(option.shortLabel)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryStat({ label, value, tone }: { label: string; value: number; tone: "good" | "warn" | "bad" }) {
  return (
    <div
      className={clsx(
        "rounded-2xl border px-4 py-4",
        tone === "good" && "border-good/25 bg-good-soft/70",
        tone === "warn" && "border-warn/25 bg-warn-soft/70",
        tone === "bad" && "border-bad/25 bg-bad-soft/70",
      )}
    >
      <p className="display text-3xl font-bold">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-muted">{label}</p>
    </div>
  );
}
