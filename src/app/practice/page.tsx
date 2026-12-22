import { PracticeCatalog } from "@/components/practice-catalog";
import { getAllTasks } from "@/lib/content.server";

export const metadata = {
  title: "Практика",
  description:
    "Задачи для собеседования с автоматической проверкой: JavaScript, React, SQL, HTML и Node.js.",
};

export default function PracticePage() {
  return <PracticeCatalog tasks={getAllTasks()} />;
}
