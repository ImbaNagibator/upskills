import Link from "next/link";
import { CloudOff } from "lucide-react";

export const metadata = {
  title: "Нет сети",
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-faint">
        <CloudOff size={24} />
      </span>
      <p className="kicker mb-2">Офлайн</p>
      <h1 className="display text-3xl font-bold">Нет подключения к сети</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Эта страница ещё не сохранена на устройстве. Уже открытые вопросы, изученные карточки и скачанные треки
        доступны без интернета. Когда сеть появится, всё синхронизируется автоматически.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        На главную
      </Link>
    </div>
  );
}
