"use client";

import type { ReactNode } from "react";
import clsx from "clsx";
import { getTrack, type TrackId } from "@/lib/tracks";
import type { QuestionLevel, QuestionType } from "@/lib/types";
import { useT } from "@/components/i18n-provider";

export const TYPE_LABELS: Record<QuestionType, string> = {
  theory: "Теория",
  output: "Что выведет код?",
  quiz: "Quiz",
  design: "System design",
  behavioral: "Behavioral",
  english: "English",
};

export function pluralRu(count: number, forms: [string, string, string]): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export function formatDateRu(timestamp: number | undefined): string {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(
    new Date(timestamp),
  );
}

export function formatDateTimeRu(timestamp: number | undefined): string {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function formatLongDateRu(timestamp: number): string {
  const value = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatDate(timestamp: number | undefined, locale: "ru" | "en"): string {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ru-RU", {
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
}

export function formatDateTime(timestamp: number | undefined, locale: "ru" | "en"): string {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function formatLongDate(timestamp: number, locale: "ru" | "en"): string {
  const value = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function TrackDot({ track, className }: { track: TrackId; className?: string }) {
  const info = getTrack(track);
  return (
    <span
      aria-hidden
      className={clsx("inline-block h-2 w-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: info?.color ?? "var(--accent)" }}
    />
  );
}

export function TrackLabel({
  track,
  className,
  short = false,
}: {
  track: TrackId;
  className?: string;
  short?: boolean;
}) {
  const info = getTrack(track);
  const t = useT();
  return (
    <span className={clsx("inline-flex items-center gap-1.5 text-xs font-semibold", className)}>
      <TrackDot track={track} />
      {short ? (info?.short ?? track) : t(info?.navTitle ?? track)}
    </span>
  );
}

export function TrackBadge({ track }: { track: TrackId }) {
  const info = getTrack(track);
  const t = useT();
  if (!info) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none"
      style={{
        color: info.color,
        borderColor: `color-mix(in srgb, ${info.color} 32%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${info.color} 10%, transparent)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: info.color }} />
      {t(info.navTitle)}
    </span>
  );
}

export function LevelBadge({ level }: { level: QuestionLevel }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide",
        level === "junior" && "border border-good/35 bg-good-soft text-good",
        level === "senior" && "bg-ink text-ink-fg",
        level === "middle" && "border border-line bg-surface-2 text-muted",
      )}
    >
      {level}
    </span>
  );
}

export function TypeBadge({ type, className }: { type: QuestionType; className?: string }) {
  const t = useT();
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-muted",
        className,
      )}
    >
      {t(TYPE_LABELS[type])}
    </span>
  );
}

export function PageHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {kicker && <p className="kicker mb-2">{kicker}</p>}
        <h1 className="display text-3xl font-bold leading-[1.08] text-fg sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  color,
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={clsx("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${safe}%`, backgroundColor: color ?? "var(--accent)" }}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card-flat flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <h3 className="display text-xl font-bold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
