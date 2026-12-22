import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-faint">
        <Compass size={24} />
      </span>
      <p className="kicker mb-2">404</p>
      <h1 className="display text-3xl font-bold">Такой страницы нет</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Возможно, ссылка устарела или в адресе опечатка. Попробуйте вернуться на главную или открыть базу вопросов.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-primary">
          На главную
        </Link>
        <Link href="/catalog/" className="btn btn-secondary">
          База вопросов
        </Link>
      </div>
    </div>
  );
}
