import { Suspense } from "react";
import { Catalog } from "@/components/catalog";
import { getAllQuestionMetas } from "@/lib/content.server";

export const metadata = {
  title: "База вопросов",
  description:
    "Все вопросы для подготовки к собеседованию Senior Fullstack: поиск, фильтры по трекам, уровню, типу и статусу изучения.",
};

export default function CatalogPage() {
  const questions = getAllQuestionMetas();
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-56 animate-pulse-soft rounded-xl bg-surface-2" />
          <div className="h-28 animate-pulse-soft rounded-2xl bg-surface-2" />
        </div>
      }
    >
      <Catalog questions={questions} />
    </Suspense>
  );
}
