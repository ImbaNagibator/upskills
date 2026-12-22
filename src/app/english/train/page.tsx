import { Suspense } from "react";
import { EnglishTrainer } from "@/components/english-trainer";

export const metadata = {
  title: "Тренировка английского",
  description: "Карточки IT-лексики и фраз для собеседования с озвучкой и интервальным повторением.",
};

export default function EnglishTrainPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 h-10 w-64 animate-pulse-soft rounded-xl bg-surface-2" />
          <div className="h-[300px] animate-pulse-soft rounded-2xl bg-surface-2" />
        </div>
      }
    >
      <EnglishTrainer />
    </Suspense>
  );
}
