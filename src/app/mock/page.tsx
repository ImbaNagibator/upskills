import { MockInterview } from "@/components/mock-interview";
import { getAllQuestionMetas } from "@/lib/content.server";

export const metadata = {
  title: "Mock-интервью",
  description: "Симуляция технического интервью: случайные вопросы, таймер, самооценка и разбор ошибок.",
};

export default function MockPage() {
  return <MockInterview questions={getAllQuestionMetas()} />;
}
