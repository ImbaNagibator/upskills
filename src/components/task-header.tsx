"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/bits";
import { useI18n } from "@/components/i18n-provider";
import type { Task } from "@/lib/content-schema";
import { localizeTask } from "@/lib/content-i18n";

export function TaskHeader({ task }: { task: Task }) {
  const { locale, t } = useI18n();
  const localized = localizeTask(task, locale);

  useEffect(() => {
    document.title = `${localized.title} · upskills`;
  }, [localized.title]);

  return (
    <>
      <nav
        className="mb-4 flex items-center gap-2 text-xs text-muted"
        aria-label={t("Хлебные крошки")}
      >
        <Link href="/practice/" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          <ArrowLeft size={13} /> {t("Практика")}
        </Link>
        <span className="text-faint">/</span>
        <span>{localized.topics[0]}</span>
      </nav>
      <PageHeader
        kicker={t("Практическая задача")}
        title={localized.title}
        description={localized.summary}
      />
    </>
  );
}
