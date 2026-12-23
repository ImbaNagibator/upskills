"use client";

import { Languages } from "lucide-react";
import { useI18n } from "./i18n-provider";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const next = locale === "ru" ? "en" : "ru";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      className="btn btn-ghost h-9 min-w-9 gap-1.5 !px-2 text-[11px] font-bold uppercase"
      aria-label={t("Язык интерфейса")}
      title={t("Язык интерфейса")}
    >
      <Languages size={16} strokeWidth={1.8} />
      {!compact && <span>{locale.toUpperCase()}</span>}
    </button>
  );
}

export function LanguageSegmented() {
  const { locale, setLocale, t } = useI18n();
  const options = [
    { value: "ru" as const, label: "Русский" },
    { value: "en" as const, label: "English" },
  ];
  return (
    <div
      className="inline-flex rounded-xl border border-line bg-surface-2 p-1"
      role="group"
      aria-label={t("Язык интерфейса")}
    >
      {options.map((option) => {
        const active = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setLocale(option.value)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            {t(option.label)}
          </button>
        );
      })}
    </div>
  );
}
