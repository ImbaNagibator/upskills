import { Suspense } from "react";
import { ReviewSession } from "@/components/review-session";

export const metadata = {
  title: "Повторение",
  description: "Активное припоминание и интервальное повторение вопросов для собеседования.",
};

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <div>
          <div className="mb-6 h-10 w-56 animate-pulse-soft rounded-xl bg-surface-2" />
          <div className="h-[320px] animate-pulse-soft rounded-2xl bg-surface-2" />
        </div>
      }
    >
      <ReviewSession />
    </Suspense>
  );
}
