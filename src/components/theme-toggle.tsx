"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type Theme } from "@/lib/theme";
import { useT } from "@/components/i18n-provider";

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('upskills-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;e.classList.toggle('dark',d);e.dataset.theme=d?'dark':'light';e.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const { theme, setTheme, ready } = useTheme();
  const order: Theme[] = ["system", "light", "dark"];
  const next = order[(order.indexOf(theme) + 1) % order.length];
  const label = theme === "system" ? "Тема: как в системе" : theme === "dark" ? "Тёмная тема" : "Светлая тема";
  const Icon = theme === "system" ? Monitor : theme === "dark" ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="btn btn-ghost h-9 w-9 !p-0"
      aria-label={`${t(label)}. ${t("Переключить")}`}
      title={`${t(label)} · ${t("нажмите, чтобы переключить")}`}
      data-ready={ready ? "true" : "false"}
    >
      <Icon size={18} strokeWidth={1.8} />
      {!compact && <span className="sr-only">{t("Сменить тему")}</span>}
    </button>
  );
}

export function ThemeSegmented() {
  const t = useT();
  const { theme, setTheme } = useTheme();
  const options: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
    { value: "system", label: "Система", icon: Monitor },
    { value: "light", label: "Светлая", icon: Sun },
    { value: "dark", label: "Тёмная", icon: Moon },
  ];
  return (
    <div className="inline-flex rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label={t("Тема оформления")}>
      {options.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            <Icon size={14} />
            {t(option.label)}
          </button>
        );
      })}
    </div>
  );
}
