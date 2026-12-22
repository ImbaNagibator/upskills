export default function Home() {
  return (
    <div className="flex min-h-[60vh] flex-col items-start justify-center">
      <p className="kicker mb-3">upskills · в разработке</p>
      <h1 className="display max-w-2xl text-4xl font-bold leading-[1.05] sm:text-6xl">
        Готовимся к собеседованию на Senior Fullstack.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
        База вопросов, практика кода, паттерны, system design, диагностика пробелов и English for IT —
        в одном приложении.
      </p>
    </div>
  );
}
