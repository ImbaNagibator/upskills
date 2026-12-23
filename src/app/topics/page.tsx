import { TopicsHub } from "@/components/topics-hub";
import { getTopicsWithData } from "@/lib/content.server";

export const metadata = {
  title: "Темы",
  description:
    "Сквозные подборки вопросов для собеседования: Event Loop и асинхронность, React и Next.js, CI/CD и релизы, SQL, безопасность, архитектура и другие.",
};

export default function TopicsPage() {
  return <TopicsHub topics={getTopicsWithData()} />;
}
