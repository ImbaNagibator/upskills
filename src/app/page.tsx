import { Dashboard } from "@/components/dashboard";
import { getAllQuestionMetas, getContentStats } from "@/lib/content.server";

export default function HomePage() {
  const questions = getAllQuestionMetas();
  const stats = getContentStats();
  return (
    <Dashboard
      questions={questions}
      contentStats={{
        tasks: stats.tasks,
        vocab: stats.vocabulary,
        phrases: stats.phrases,
        diagnostic: stats.diagnostic,
      }}
    />
  );
}
