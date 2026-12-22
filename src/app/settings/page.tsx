import { SettingsPanel } from "@/components/settings-panel";
import { getAllQuestions } from "@/lib/content.server";
import { TRACKS } from "@/lib/tracks";

export const metadata = {
  title: "Настройки",
  description: "Дневная цель, тема, синхронизация, резервные копии и офлайн-доступ.",
};

export default function SettingsPage() {
  const questions = getAllQuestions();
  const trackCounts: Record<string, number> = {};
  for (const track of TRACKS) {
    trackCounts[track.id] = questions.filter((question) => question.track === track.id).length;
  }
  return <SettingsPanel tracks={TRACKS} trackCounts={trackCounts} />;
}
