"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, GitMerge } from "lucide-react";
import { GradeFilter } from "@/components/grade-filter";
import { PageHeader, ProgressBar } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import { getDb } from "@/lib/db";
import { ALL_GRADES, GRADE_LABELS, normalizeGrades, type Grade } from "@/lib/grades";
import { pluralize } from "@/lib/i18n";
import { getTrack } from "@/lib/tracks";

export type TopicHubItem = {
  id: string;
  title: string;
  description: string;
  order: number;
  questionIds: string[];
  trackIds: string[];
  gradeCounts: Record<Grade, number>;
};

export function TopicsHub({ topics }: { topics: TopicHubItem[] }) {
  const { locale, t } = useI18n();
  const [grades, setGrades] = useState<Grade[]>([...ALL_GRADES]);
  const [track, setTrack] = useState<string>("all");
  const progress = useLiveQuery(() => getDb().progress.toArray(), [], undefined);
  const masteredIds = useMemo(
    () => new Set((progress ?? []).filter((item) => item.status === "mastered").map((item) => item.id)),
    [progress],
  );
  const completedAnyIds = useMemo(() => new Set((progress ?? []).map((item) => item.id)), [progress]);

  const gradeTotals = useMemo(() => {
    const totals: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const topic of topics) {
      for (const grade of ALL_GRADES) totals[grade] += topic.gradeCounts[grade] ?? 0;
    }
    return totals;
  }, [topics]);

  const allTrackIds = useMemo(() => {
    const ids = new Set<string>();
    for (const topic of topics) for (const id of topic.trackIds) ids.add(id);
    return [...ids];
  }, [topics]);

  const items = useMemo(() => {
    return topics
      .filter((topic) => track === "all" || topic.trackIds.includes(track))
      .map((topic) => {
        const selectedCount = ALL_GRADES.filter((grade) => grades.includes(grade)).reduce(
          (sum, grade) => sum + (topic.gradeCounts[grade] ?? 0),
          0,
        );
        const mastered = topic.questionIds.filter((id) => masteredIds.has(id)).length;
        const started = topic.questionIds.filter((id) => completedAnyIds.has(id)).length;
        return { topic, selectedCount, mastered, started };
      })
      .filter((entry) => entry.selectedCount > 0);
  }, [topics, grades, track, masteredIds, completedAnyIds]);

  const effectiveGrades = normalizeGrades(grades);

  return (
    <div>
      <PageHeader
        kicker={t("Сквозные подборки")}
        title={t("Темы")}
        description={t(
          "Не привязанные к одному треку подборки: Event Loop и асинхронность, React и Next.js: рендеринг и данные, CI/CD и релизы, SQL и базы данных, безопасность, архитектура и другие. Выберите грейды — и тренируйте тему целиком или точечно.",
        )}
      />

      <div className="card-flat p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <GradeFilter
              value={effectiveGrades}
              onChange={setGrades}
              counts={gradeTotals}
              showPresets
            />
          </div>
          <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-muted lg:w-64">
            {t("Трек в подборке")}
            <select
              value={track}
              onChange={(event) => setTrack(event.target.value)}
              className="input !h-9 w-full !py-1.5 !pr-8 !text-xs font-semibold"
            >
              <option value="all">{t("Все треки")}</option>
              {allTrackIds.map((id) => (
                <option key={id} value={id}>
                  {t(getTrack(id)?.navTitle ?? id)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {t("Показано")} <b className="text-fg">{items.length}</b>{" "}
          {pluralize(locale, items.length, {
            ru: ["тема", "темы", "тем"],
            en: ["topic", "topics"],
          })}{" "}
          · {t("вопросов по выбранным грейдам:")}{" "}
          <b className="text-fg">
            {ALL_GRADES.filter((grade) => effectiveGrades.includes(grade)).reduce(
              (sum, grade) => sum + gradeTotals[grade],
              0,
            )}
          </b>{" "}
          {t("(вопросы могут входить в несколько тем). Прогресс считается по всем вопросам темы.")}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="card-flat mt-4 px-6 py-12 text-center">
          <p className="font-semibold">{t("В этой выборке пока нет вопросов")}</p>
          <p className="mt-1 text-sm text-muted">
            {t(
              "Попробуйте выбрать больше грейдов или другой трек. Новые вопросы появляются в волнах расширения базы.",
            )}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid items-start gap-3 md:grid-cols-2">
          {items.map(({ topic, selectedCount, mastered, started }) => {
            const pct = selectedCount > 0 ? Math.round((mastered / selectedCount) * 100) : 0;
            return (
              <Link
                key={topic.id}
                href={`/topics/${topic.id}/`}
                className="card-flat group flex h-full flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="kicker mb-1 flex items-center gap-1.5">
                      <GitMerge size={12} /> {t("Сквозная тема")}
                    </p>
                    <h2 className="display text-xl font-bold leading-tight text-fg transition-colors group-hover:text-accent">
                      {t(topic.title)}
                    </h2>
                  </div>
                  <span className="display shrink-0 text-2xl font-bold text-fg">{selectedCount}</span>
                </div>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t(topic.description)}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ALL_GRADES.map((grade) => {
                    const count = topic.gradeCounts[grade] ?? 0;
                    if (!effectiveGrades.includes(grade)) return null;
                    return (
                      <span
                        key={grade}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-muted"
                      >
                        <span
                          className={
                            grade === "junior"
                              ? "h-1.5 w-1.5 rounded-full bg-good"
                              : grade === "middle"
                                ? "h-1.5 w-1.5 rounded-full bg-info"
                                : "h-1.5 w-1.5 rounded-full bg-accent"
                          }
                        />
                        {GRADE_LABELS[grade]} {count}
                      </span>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {topic.trackIds.slice(0, 4).map((trackId) => (
                    <span key={trackId} className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] text-muted">
                      {t(getTrack(trackId)?.navTitle ?? trackId)}
                    </span>
                  ))}
                  {topic.trackIds.length > 4 && (
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] text-muted">
                      +{topic.trackIds.length - 4}
                    </span>
                  )}
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                    <span>
                      {t("Начато {started} · освоено {mastered} из {selected}", {
                        started,
                        mastered,
                        selected: selectedCount,
                      })}
                    </span>
                    <span className="font-mono">{pct}%</span>
                  </div>
                  <ProgressBar value={pct} />
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                    {t("Открыть тему")} <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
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
