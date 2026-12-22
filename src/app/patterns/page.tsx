import { PatternsExplorer } from "@/components/patterns-explorer";
import { getAllPatterns } from "@/lib/content.server";

export const metadata = {
  title: "Паттерны",
  description: "Справочник GoF-паттернов и архитектурных приёмов с примерами на TypeScript.",
};

export default function PatternsPage() {
  return <PatternsExplorer patterns={getAllPatterns()} />;
}
