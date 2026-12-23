"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import clsx from "clsx";
import {
  ChartNoAxesColumnIncreasing,
  Code2,
  Gauge,
  House,
  Languages,
  Layers,
  LibraryBig,
  Mic,
  MoreHorizontal,
  RefreshCw,
  Settings,
  Shapes,
  WifiOff,
} from "lucide-react";
import { stripBase } from "@/lib/base-path";
import { AccountBadge } from "./account-badge";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { useI18n } from "./i18n-provider";

type NavItem = {
  href: string;
  label: string;
  icon: typeof House;
  match?: string[];
};

const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Сегодня", icon: House },
  { href: "/catalog/", label: "База вопросов", icon: LibraryBig, match: ["/catalog", "/questions"] },
  { href: "/review/", label: "Повторение", icon: RefreshCw, match: ["/review"] },
  { href: "/practice/", label: "Практика", icon: Code2, match: ["/practice"] },
  { href: "/mock/", label: "Mock-интервью", icon: Mic, match: ["/mock"] },
];

const SECONDARY_NAV: NavItem[] = [
  { href: "/assessment/", label: "Диагностика", icon: Gauge, match: ["/assessment"] },
  { href: "/topics/", label: "Темы", icon: Layers, match: ["/topics"] },
  { href: "/patterns/", label: "Паттерны", icon: Shapes, match: ["/patterns"] },
  { href: "/english/", label: "English for IT", icon: Languages, match: ["/english"] },
  { href: "/progress/", label: "Прогресс", icon: ChartNoAxesColumnIncreasing, match: ["/progress"] },
  { href: "/settings/", label: "Настройки", icon: Settings, match: ["/settings"] },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Сегодня", icon: House },
  { href: "/catalog/", label: "База", icon: LibraryBig, match: ["/catalog", "/questions"] },
  { href: "/practice/", label: "Практика", icon: Code2, match: ["/practice"] },
  { href: "/review/", label: "Повтор", icon: RefreshCw, match: ["/review"] },
  { href: "/more/", label: "Ещё", icon: MoreHorizontal },
];

const ROUTE_TITLES: Record<string, string> = {
  "/": "Сегодня",
  "/catalog": "База вопросов",
  "/review": "Повторение",
  "/practice": "Практика",
  "/mock": "Mock-интервью",
  "/assessment": "Диагностика",
  "/topics": "Темы",
  "/patterns": "Паттерны",
  "/english": "English for IT",
  "/progress": "Прогресс",
  "/settings": "Настройки",
  "/more": "Ещё",
  "/offline": "Нет сети",
};

function normalizePath(pathname: string): string {
  const clean = stripBase(pathname || "/").replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

function isItemActive(path: string, item: NavItem): boolean {
  const targets = [item.href, ...(item.match ?? [])].map((href) => href.replace(/\/+$/, "") || "/");
  return targets.some((target) => {
    if (target === "/") return path === "/";
    return path === target || path.startsWith(`${target}/`);
  });
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(window.navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href="/" className="group inline-flex items-baseline gap-1.5" aria-label={t("upskills — на главную")}>
      <span
        className={clsx(
          "font-display font-bold leading-none tracking-[-0.03em] text-fg transition-colors group-hover:text-accent",
          compact ? "text-[25px]" : "text-[28px]",
        )}
      >
        upskills
      </span>
      <span className="h-2 w-2 rounded-full bg-accent transition-transform group-hover:scale-125" />
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const path = normalizePath(pathname);
  const online = useOnlineStatus();

  useEffect(() => {
    const titleKey = ROUTE_TITLES[path];
    if (titleKey) document.title = `${t(titleKey)} · upskills`;
  }, [path, t]);

  const isMobilePrimary = MOBILE_NAV.slice(0, 4).some((item) => isItemActive(path, item));
  const moreActive = !isMobilePrimary && path !== "/";

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 pb-6 pt-7">
          <Logo />
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
            Senior Fullstack Prep
          </p>
        </div>

        <nav className="thin-scroll flex-1 overflow-y-auto px-3.5 pb-4" aria-label={t("Основная навигация")}>
          <p className="kicker px-2.5 pb-2">{t("Подготовка")}</p>
          <ul className="space-y-0.5">
            {PRIMARY_NAV.map((item) => (
              <SidebarLink key={item.href} item={item} active={isItemActive(path, item)} />
            ))}
          </ul>
          <p className="kicker px-2.5 pb-2 pt-6">{t("Ещё")}</p>
          <ul className="space-y-0.5">
            {SECONDARY_NAV.map((item) => (
              <SidebarLink key={item.href} item={item} active={isItemActive(path, item)} />
            ))}
          </ul>
        </nav>

        <div className="px-3.5 pb-3">
          <AccountBadge variant="sidebar" />
        </div>

        <div className="border-t border-line px-6 py-5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={clsx(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                online ? "text-muted" : "text-warn",
              )}
            >
              <span
                className={clsx(
                  "h-1.5 w-1.5 rounded-full",
                  online ? "bg-good" : "bg-warn",
                )}
              />
              {online ? t("Local-first · на устройстве") : t("Нет сети — работаем офлайн")}
            </span>
            <LanguageToggle compact />
            <ThemeToggle compact />
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo compact />
          <div className="flex items-center gap-1">
            {!online && (
              <span className="mr-1 inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn">
                <WifiOff size={12} /> {t("офлайн")}
              </span>
            )}
            <AccountBadge variant="mobile" />
            <LanguageToggle compact />
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      <div className="lg:pl-[264px]">
        <main className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-9">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label={t("Мобильная навигация")}
      >
        <ul className="mx-auto grid h-[62px] max-w-xl grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/more/" ? moreActive : isItemActive(path, item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "relative flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors",
                    active ? "text-accent" : "text-muted active:text-fg",
                  )}
                >
                  {active && (
                    <span className="absolute top-0 h-[2.5px] w-7 rounded-b-full bg-accent" aria-hidden />
                  )}
                  <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const { t } = useI18n();
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
          active
            ? "bg-accent-soft text-fg"
            : "text-muted hover:bg-surface-2 hover:text-fg",
        )}
      >
        <Icon
          size={18}
          strokeWidth={active ? 2.2 : 1.8}
          className={clsx("shrink-0 transition-colors", active ? "text-accent" : "text-faint group-hover:text-muted")}
        />
        <span className="truncate">{t(item.label)}</span>
        {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />}
      </Link>
    </li>
  );
}
