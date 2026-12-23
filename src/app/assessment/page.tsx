import { Assessment } from "@/components/assessment";
import { getDiagnosticQuestions } from "@/lib/content.server";

export const metadata = {
  title: "Стартовая диагностика",
  description:
    "39 вопросов по всем трекам Senior Fullstack и English с выбором грейдов Junior / Middle / Senior: определите сильные стороны и пробелы за 5–15 минут.",
};

export default function AssessmentPage() {
  return <Assessment questions={getDiagnosticQuestions()} />;
}
