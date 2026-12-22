import { ProgressView } from "@/components/progress-view";
import { getAllQuestionMetas, getAllTasks } from "@/lib/content.server";

export const metadata = {
  title: "Прогресс",
  description: "Освоение тем, активность, слабые места и результаты стартовой диагностики.",
};

export default function ProgressPage() {
  return <ProgressView questions={getAllQuestionMetas()} tasksTotal={getAllTasks().length} />;
}
