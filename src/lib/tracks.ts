export type TrackId =
  | "javascript"
  | "typescript"
  | "browser"
  | "react"
  | "nextjs"
  | "tailwind"
  | "nodejs"
  | "backend"
  | "databases"
  | "architecture"
  | "system-design"
  | "engineering"
  | "behavioral"
  | "english";

export type Track = {
  id: TrackId;
  title: string;
  navTitle: string;
  short: string;
  description: string;
  color: string;
  prefix: string;
  count: number;
  order: number;
};

export const TRACKS: Track[] = [
  {
    id: "javascript",
    title: "JavaScript и event loop",
    navTitle: "JavaScript",
    short: "JS",
    description:
      "Замыкания, прототипы, this, промисы, async/await, event loop, память и внутренние механизмы языка.",
    color: "#e2b23c",
    prefix: "js-",
    count: 100,
    order: 1,
  },
  {
    id: "typescript",
    title: "TypeScript",
    navTitle: "TypeScript",
    short: "TS",
    description:
      "Типовая система, generics, narrowing, utility types, типизация React и API, строгий режим.",
    color: "#5b8def",
    prefix: "ts-",
    count: 100,
    order: 2,
  },
  {
    id: "browser",
    title: "Браузер, сети и безопасность",
    navTitle: "Браузер и сети",
    short: "Web",
    description:
      "Рендеринг, DOM, события, HTTP, cookies, CORS, CSP, XSS/CSRF, производительность и Core Web Vitals.",
    color: "#2fb7a5",
    prefix: "web-",
    count: 100,
    order: 3,
  },
  {
    id: "react",
    title: "React",
    navTitle: "React",
    short: "React",
    description:
      "Рендеринг и reconciliation, хуки, конкурентные возможности, Server Components, Compiler, паттерны и производительность.",
    color: "#27b3d1",
    prefix: "react-",
    count: 100,
    order: 4,
  },
  {
    id: "nextjs",
    title: "Next.js",
    navTitle: "Next.js",
    short: "Next",
    description:
      "App Router, Server и Client Components, кеширование, Server Actions, маршрутизация, деплой и безопасность.",
    color: "#8b8cf9",
    prefix: "next-",
    count: 100,
    order: 5,
  },
  {
    id: "tailwind",
    title: "Tailwind CSS и CSS",
    navTitle: "Tailwind и CSS",
    short: "CSS",
    description:
      "Tailwind v4, каскад и слои, современная вёрстка, container queries, доступность и архитектура стилей.",
    color: "#16a8c7",
    prefix: "css-",
    count: 100,
    order: 6,
  },
  {
    id: "nodejs",
    title: "Node.js",
    navTitle: "Node.js",
    short: "Node",
    description:
      "Event loop и libuv, потоки, buffers, worker threads, cluster, модули, ошибки, память и профилирование.",
    color: "#5fa04e",
    prefix: "node-",
    count: 100,
    order: 7,
  },
  {
    id: "backend",
    title: "Backend, API и auth",
    navTitle: "Backend и API",
    short: "API",
    description:
      "HTTP и REST, идемпотентность, пагинация, валидация, сессии и JWT, OAuth/OIDC, rate limiting, очереди, наблюдаемость.",
    color: "#e07a5f",
    prefix: "api-",
    count: 100,
    order: 8,
  },
  {
    id: "databases",
    title: "Базы данных",
    navTitle: "Базы данных",
    short: "DB",
    description:
      "SQL, JOIN и агрегаты, индексы, планы запросов, транзакции и MVCC, блокировки, миграции, Redis, MongoDB, масштабирование.",
    color: "#d65f92",
    prefix: "db-",
    count: 100,
    order: 9,
  },
  {
    id: "architecture",
    title: "Паттерны и архитектура",
    navTitle: "Паттерны",
    short: "Arch",
    description:
      "GoF-паттерны в TypeScript, архитектурные стили, SOLID, DDD, монолиты и микросервисы, надёжность и интеграции.",
    color: "#ee8a44",
    prefix: "arch-",
    count: 100,
    order: 10,
  },
  {
    id: "system-design",
    title: "System design",
    navTitle: "System design",
    short: "SD",
    description:
      "Полный цикл проектирования продукта: требования, оценки, данные, API, клиент, кеши, очереди, отказоустойчивость.",
    color: "#c9a22b",
    prefix: "sd-",
    count: 100,
    order: 11,
  },
  {
    id: "engineering",
    title: "Тестирование, CI/CD и observability",
    navTitle: "Инженерия",
    short: "Eng",
    description:
      "Пирамида тестов, RTL и Playwright, CI/CD, Docker, логи, метрики, трейсы, фичефлаги и деплой-стратегии.",
    color: "#5f9f96",
    prefix: "qa-",
    count: 100,
    order: 12,
  },
  {
    id: "behavioral",
    title: "Behavioral и разбор проекта",
    navTitle: "Behavioral",
    short: "Soft",
    description:
      "Истории о конфликтах, сроках, инцидентах и лидерстве: STAR, глубина проекта и вопросы к интервьюеру.",
    color: "#df6f8f",
    prefix: "beh-",
    count: 40,
    order: 13,
  },
  {
    id: "english",
    title: "English for IT",
    navTitle: "English",
    short: "EN",
    description:
      "Грамматика и лексика для технических собеседований, дейликов, code review и обсуждения trade-offs.",
    color: "#a98cf0",
    prefix: "en-",
    count: 100,
    order: 14,
  },
];

export const TRACK_IDS = TRACKS.map((track) => track.id);

export function getTrack(id: string): Track | undefined {
  return TRACKS.find((track) => track.id === id);
}

export function getTrackOrThrow(id: string): Track {
  const track = getTrack(id);
  if (!track) throw new Error(`Unknown track: ${id}`);
  return track;
}
