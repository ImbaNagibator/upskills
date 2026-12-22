import { Assessment } from "@/components/assessment";
import { getDiagnosticQuestions } from "@/lib/content.server";

export const metadata = {
  title: "Стартовая диагностика",
  description:
    "26 вопросов по всем трекам Senior Fullstack и English: определите сильные стороны и пробелы за 10–15 минут.",
};

export default function AssessmentPage() {
  return <Assessment questions={getDiagnosticQuestions()} />;
}
