"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  Gauge,
  Languages,
  Layers,
  Mic,
  Settings,
  Shapes,
} from "lucide-react";
import { PageHeader } from "@/components/bits";
import { useT } from "@/components/i18n-provider";

const ITEMS = [
  {
    href: "/assessment/",
    title: "Стартовая диагностика",
    description: "39 вопросов по всем трекам и English с выбором грейдов Junior / Middle / Senior. Покажет сильные стороны и пробелы, с которых стоит начать.",
    icon: Gauge,
    accent: "#ee8a44",
  },
  {
    href: "/mock/",
    title: "Mock-интервью",
    description: "Случайные вопросы с таймером и самооценкой. Проверьте себя в условиях, близких к реальному интервью.",
    icon: Mic,
    accent: "#e4572e",
  },
  {
    href: "/english/",
    title: "English for IT",
    description: "IT-лексика и фразы для собеседований, дейликов и code review. Карточки с озвучкой и повторением.",
    icon: Languages,
    accent: "#a98cf0",
  },
  {
    href: "/topics/",
    title: "Темы",
    description: "Сквозные подборки по грейдам: Event Loop и асинхронность, React и Next.js, CI/CD, SQL, безопасность, архитектура.",
    icon: Layers,
    accent: "#c9971c",
  },
  {
    href: "/patterns/",
    title: "Паттерны",
    description: "GoF и прикладные паттерны: задача, решение, когда применять и когда не стоит.",
    icon: Shapes,
    accent: "#5b8def",
  },
  {
    href: "/progress/",
    title: "Прогресс",
    description: "Освоение треков, календарь активности, слабые места и результаты диагностики.",
    icon: ChartNoAxesColumnIncreasing,
    accent: "#5f9f96",
  },
  {
    href: "/settings/",
    title: "Настройки",
    description: "Дневная цель, тема оформления, синхронизация между устройствами, экспорт и офлайн-доступ.",
    icon: Settings,
    accent: "#65665c",
  },
];

export default function MorePage() {
  const t = useT();
  return (
    <div>
      <PageHeader
        kicker={t("Навигация")}
        title={t("Ещё")}
        description={t("Диагностика, mock-интервью, английский, паттерны и настройки — всё, что не поместилось в нижнюю панель.")}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="card-flat group flex items-start gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-card)]"
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  color: item.accent,
                  backgroundColor: `color-mix(in srgb, ${item.accent} 13%, transparent)`,
                }}
              >
                <Icon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fg group-hover:text-accent">{t(item.title)}</span>
                  <ArrowUpRight size={16} className="shrink-0 text-faint group-hover:text-accent" />
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{t(item.description)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
