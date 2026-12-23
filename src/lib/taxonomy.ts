import type { TrackId } from "./tracks";

export type SectionDef = {
  id: string;
  title: string;
  description: string;
};

export type TopicDef = {
  id: string;
  title: string;
  description: string;
  order: number;
};

/**
 * Подтемы внутри каждого трека. Используются для поля `section` у вопроса,
 * фильтра в каталоге и тренировок по узкой теме.
 */
export const TRACK_SECTIONS: Record<TrackId, SectionDef[]> = {
  javascript: [
    { id: "js-basics", title: "Основы языка и типы", description: "Типы, приведение, равенство, NaN, Symbol, BigInt." },
    { id: "js-scope-closures", title: "Scope, hoisting и замыкания", description: "Лексическое окружение, var/let/const, замыкания." },
    { id: "js-functions-this", title: "Функции и this", description: "this, call/apply/bind, стрелочные функции, аргументы." },
    { id: "js-objects-prototypes", title: "Объекты, прототипы и классы", description: "Прототипная цепочка, дескрипторы, классы, приватные поля." },
    { id: "js-async-promises", title: "Промисы, async/await и отмена", description: "Состояния промисов, цепочки, ошибки, AbortController, ретраи." },
    { id: "js-event-loop", title: "Event loop и планирование", description: "Очереди задач, микрозадачи, таймеры, nextTick, порядок вывода." },
    { id: "js-modules-iterators", title: "Модули, итераторы и генераторы", description: "ESM/CJS, протоколы итерации, генераторы, async iterators." },
    { id: "js-errors-memory", title: "Ошибки, память и метапрограммирование", description: "Обработка ошибок, GC, WeakMap, Proxy/Reflect." },
  ],
  typescript: [
    { id: "ts-basics-types", title: "Базовые типы и объединения", description: "any/unknown/never/void, union и intersection, литералы." },
    { id: "ts-narrowing", title: "Narrowing и type guards", description: "Сужение типов, discriminated unions, predicates, assertions." },
    { id: "ts-generics", title: "Generics", description: "Ограничения, inference, keyof, значения по умолчанию." },
    { id: "ts-advanced-types", title: "Продвинутые типы", description: "Conditional, mapped, template literal, infer, рекурсивные типы." },
    { id: "ts-objects-utility", title: "Объектные типы и utility types", description: "interface vs type, Partial/Pick/Omit, Record, satisfies, assertions." },
    { id: "ts-config-runtime", title: "Компилятор, конфигурация и runtime", description: "strict-флаги, .d.ts, модули, TypeScript 7, type stripping, схемы." },
    { id: "ts-patterns-api", title: "Паттерны типизации API и React", description: "Branded types, типизация пропсов, событий, ошибок и контрактов." },
  ],
  browser: [
    { id: "web-rendering", title: "Рендеринг и DOM", description: "Критический путь, DOM-дерево, layout, paint, reflow." },
    { id: "web-events-dom", title: "События и наблюдатели", description: "Всплытие, делегирование, passive, Intersection/ResizeObserver." },
    { id: "web-http", title: "HTTP, HTTPS и кеширование", description: "HTTP/1.1–3, заголовки, коды, TLS, Cache-Control, ETag." },
    { id: "web-storage-privacy", title: "Хранилища, куки и приватность", description: "Cookies, localStorage, IndexedDB, квоты, third-party cookies." },
    { id: "web-security", title: "Безопасность веба", description: "CORS, CSP, XSS, CSRF, clickjacking, same-origin policy." },
    { id: "web-network-realtime", title: "Сеть, fetch и realtime", description: "Fetch, AbortController, WebSocket, SSE, Web Workers, Service Worker." },
    { id: "web-performance-a11y", title: "Производительность и доступность", description: "Core Web Vitals, загрузка ресурсов, шрифты, a11y, bfcache." },
  ],
  react: [
    { id: "react-fundamentals", title: "Компоненты, JSX и состояние", description: "JSX, props, state, списки и ключи, композиция." },
    { id: "react-hooks", title: "Хуки", description: "useState, useEffect, useRef, useMemo, useContext, useReducer, кастомные хуки." },
    { id: "react-forms-events", title: "Формы, события и границы ошибок", description: "Controlled/uncontrolled, события, порталы, error boundaries." },
    { id: "react-rendering", title: "Рендеринг, reconciliation и производительность", description: "Fiber, батчинг, ключи, memo, профилирование, виртуализация." },
    { id: "react-concurrent", title: "Конкурентный React", description: "Transitions, useDeferredValue, Suspense, lazy, Activity." },
    { id: "react-server", title: "Server Components и Actions", description: "RSC, Client boundary, Actions, useActionState, useOptimistic, гидратация." },
    { id: "react-patterns-quality", title: "Паттерны, состояние, тесты и Compiler", description: "Compound components, state management, RTL, a11y, React Compiler." },
  ],
  nextjs: [
    { id: "next-routing", title: "Маршрутизация и App Router", description: "Файловые конвенции, layouts, params/searchParams, Link, навигация." },
    { id: "next-rendering", title: "Server и Client Components", description: "Границы client, RSC, streaming, Suspense, гидратация." },
    { id: "next-data-caching", title: "Данные и кеширование", description: "Data fetching, слои кеша, Cache Components, use cache, revalidate." },
    { id: "next-mutations", title: "Server Actions и Route Handlers", description: "Мутации, формы, безопасность действий, auth-проверки, ошибки." },
    { id: "next-config-deploy", title: "Конфигурация, SEO и деплой", description: "Metadata, изображения, шрифты, static export, self-hosting, observability." },
    { id: "next-security-proxy", title: "Proxy, auth и безопасность", description: "proxy.ts, защита маршрутов, секреты, XSS, безопасность зависимостей." },
    { id: "next-migration-testing", title: "Миграция, тестирование и антипаттерны", description: "Pages Router → App, тестирование, типичные ошибки, изменения Next.js 16." },
  ],
  tailwind: [
    { id: "css-tailwind-core", title: "Tailwind v4: основы и конфигурация", description: "Сканирование, CSS-first @theme, @utility, @custom-variant." },
    { id: "css-cascade-layers", title: "Каскад, слои и организация стилей", description: "Specificity, @layer, !important, @apply vs компоненты." },
    { id: "css-layout", title: "Layout: Grid, Flexbox и современные возможности", description: "Grid, flex, logical properties, container queries." },
    { id: "css-responsive", title: "Адаптивность и типографика", description: "Mobile-first, breakpoints, clamp(), fluid type, контейнеры." },
    { id: "css-modern-selectors", title: "Селекторы и современный CSS", description: ":has(), :is(), :where(), nesting, @property, data-/aria-варианты." },
    { id: "css-visual-effects", title: "Цвет, анимации и эффекты", description: "oklch, color-mix, градиенты, transitions, view transitions." },
    { id: "css-accessibility", title: "Доступность и состояния", description: "focus-visible, контраст, prefers-reduced-motion, sr-only, состояния." },
    { id: "css-tailwind-architecture", title: "Архитектура Tailwind в большом приложении", description: "Динамические классы, CVA, RSC, производительность, размер CSS." },
  ],
  nodejs: [
    { id: "node-runtime-event-loop", title: "Runtime, event loop и libuv", description: "Фазы event loop, nextTick, микрозадачи, thread pool." },
    { id: "node-modules-tooling", title: "Модули, TypeScript и инструменты", description: "ESM/CJS, exports, type stripping, встроенный test runner." },
    { id: "node-async-errors", title: "Асинхронность, ошибки и контекст", description: "AsyncLocalStorage, обработка ошибок, fetch/undici, AbortController." },
    { id: "node-buffers-streams", title: "Буферы и потоки", description: "Buffer, Readable/Writable/Transform, backpressure, pipeline." },
    { id: "node-fs-http", title: "Файлы, HTTP и жизненный цикл сервера", description: "fs, HTTP-сервер, таймауты, graceful shutdown, сигналы." },
    { id: "node-workers-scaling", title: "Worker threads, cluster и масштабирование", description: "CPU-bound задачи, cluster, child_process, stateless-подход." },
    { id: "node-performance-security", title: "Память, производительность и безопасность", description: "Утечки, профилирование, ReDoS, prototype pollution, кеши, архитектура." },
  ],
  backend: [
    { id: "api-http-rest", title: "HTTP, REST и контракты", description: "Методы, коды, заголовки, версионирование, формат ошибок." },
    { id: "api-design-patterns", title: "Паттерны API", description: "Пагинация, идемпотентность, кеширование, rate limiting, webhooks, realtime." },
    { id: "api-auth", title: "Аутентификация", description: "Пароли, сессии, JWT, refresh, OAuth/OIDC, PKCE, SSO." },
    { id: "api-security", title: "Авторизация и безопасность API", description: "RBAC/ABAC, IDOR/BOLA, OWASP API, инъекции, SSRF, multi-tenancy." },
    { id: "api-queues-caching", title: "Очереди, фоновые задачи и кеш", description: "At-least-once, outbox, DLQ, Redis, инвалидация кеша." },
    { id: "api-observability-scale", title: "Observability и масштабирование", description: "Логи, метрики, трассировка, graceful shutdown, stateless, multi-region." },
    { id: "api-architecture", title: "Архитектура API и интеграции", description: "REST vs GraphQL vs tRPC, BFF, gateway, эволюция контрактов." },
  ],
  databases: [
    { id: "db-sql-basics", title: "SQL: JOIN, агрегаты и NULL", description: "Реляционная модель, ключи, JOIN, GROUP BY, NULL." },
    { id: "db-sql-advanced", title: "Продвинутый SQL", description: "CTE, оконные функции, UPSERT, JSONB, массивы, даты, views." },
    { id: "db-schema-design", title: "Моделирование данных", description: "Нормализация, денормализация, ограничения, выбор типов." },
    { id: "db-indexes-plans", title: "Индексы и планы запросов", description: "B-tree, составные индексы, EXPLAIN, статистика, полнотекстовый поиск." },
    { id: "db-transactions", title: "Транзакции, MVCC и блокировки", description: "ACID, уровни изоляции, аномалии, deadlocks, оптимистичные блокировки." },
    { id: "db-scale-distributed", title: "Масштабирование и распределённые данные", description: "Репликация, шардирование, партиционирование, CAP/PACELC, пулы соединений." },
    { id: "db-redis-mongo", title: "Redis, MongoDB и выбор хранилища", description: "Структуры Redis, eviction, кеш-паттерны, документные БД, pgvector." },
  ],
  architecture: [
    { id: "arch-principles", title: "Принципы проектирования", description: "SOLID, DRY/KISS/YAGNI, связность, композиция vs наследование." },
    { id: "arch-gof-creational", title: "Порождающие паттерны", description: "Factory Method, Abstract Factory, Builder, Prototype, Singleton." },
    { id: "arch-gof-structural", title: "Структурные паттерны", description: "Adapter, Decorator, Facade, Proxy, Composite, Bridge." },
    { id: "arch-gof-behavioral", title: "Поведенческие паттерны", description: "Strategy, Observer, Command, State, Chain of Responsibility и другие." },
    { id: "arch-app-patterns", title: "Прикладные паттерны", description: "Repository, DI, Middleware, State Machine, Retry, Outbox, Saga, CQRS." },
    { id: "arch-styles", title: "Архитектурные стили", description: "Слоистая, гексагональная, чистая, событийная, монолит vs микросервисы." },
    { id: "arch-integrations-decisions", title: "Интеграции и архитектурные решения", description: "Контракты, согласованность, идемпотентность, эволюция схем, ADR, trade-offs." },
  ],
  "system-design": [
    { id: "sd-methodology", title: "Методология system design", description: "Требования, оценки, QPS, хранилище, trade-offs, структура ответа." },
    { id: "sd-web-products", title: "Веб-продукты и сервисы", description: "Ссылки, лента, комментарии, поиск, каталог, бронирование, оплата." },
    { id: "sd-realtime-collab", title: "Realtime и совместная работа", description: "Чат, presence, совместное редактирование, live-дашборды, уведомления." },
    { id: "sd-data-pipelines", title: "Данные, ленты и аналитика", description: "События, аналитика, рекомендации, индексация, файловая синхронизация." },
    { id: "sd-platform-multitenant", title: "Платформы и multi-tenant", description: "SaaS, фичефлаги, эксперименты, API gateway, auth, rate limiting." },
    { id: "sd-media-messaging", title: "Медиа, гео и доставка", description: "Изображения/видео, CDN, email/push, link preview, геопоиск." },
    { id: "sd-reliability-scale", title: "Надёжность и масштабирование", description: "Кеши, очереди, идемпотентность, отказоустойчивость, миграции." },
  ],
  engineering: [
    { id: "qa-unit-integration", title: "Пирамида тестов и unit/integration", description: "Стратегия тестирования, поведение vs реализация, фикстуры, coverage." },
    { id: "qa-frontend-testing", title: "Frontend-тесты: RTL, Playwright, a11y", description: "Компонентные и e2e-тесты, userEvent, визуальные тесты, flaky." },
    { id: "qa-api-contracts", title: "API, контрактные тесты и TDD", description: "Тестирование API, contract testing, моки, TDD." },
    { id: "qa-ci-pipelines", title: "CI-пайплайны и GitHub Actions", description: "Этапы CI, кеш, матрицы, параллелизм, обязательные проверки, секреты." },
    { id: "qa-cd-release", title: "CD, Docker и релизы", description: "Docker, окружения, canary/blue-green, feature flags, rollback, миграции." },
    { id: "qa-git-collaboration", title: "Git, ветвление и code review", description: "Trunk-based, GitFlow, маленькие PR, ревью, релизные ветки, monorepo." },
    { id: "qa-observability", title: "Observability: логи, метрики, трейсы", description: "Structured logs, RED/USE, OpenTelemetry, SLO, алерты, инциденты." },
    { id: "qa-performance-quality", title: "Производительность и качество", description: "Нагрузочные тесты, Core Web Vitals, бюджеты, Lighthouse CI, code quality." },
  ],
  behavioral: [
    { id: "beh-self-intro", title: "Самопрезентация и мотивация", description: "Рассказ о себе, путь в профессии, вопросы интервьюеру." },
    { id: "beh-project-impact", title: "Проекты и влияние", description: "Сложные проекты, достижения, измеримый результат, trade-offs." },
    { id: "beh-conflicts-failures", title: "Конфликты, ошибки и инциденты", description: "Несогласие, обратная связь, ошибки, postmortem." },
    { id: "beh-leadership-growth", title: "Лидерство, менторство и рост", description: "Менторинг, code review, приоритизация, неопределённость, обучение." },
  ],
  english: [
    { id: "en-tenses", title: "Времена и аспекты", description: "Present/Past/Future, Perfect, Continuous в рабочих ситуациях." },
    { id: "en-modals-conditionals", title: "Модальные глаголы и условные предложения", description: "Вежливые просьбы, can/could/should, conditionals." },
    { id: "en-nouns-articles", title: "Существительные, артикли и количество", description: "a/an/the, исчисляемые/неисчисляемые, местоимения, quantifiers." },
    { id: "en-prepositions-connectors", title: "Предлоги и связки", description: "in/on/at, since/for/during, linking words, relative clauses." },
    { id: "en-verb-patterns", title: "Глагольные конструкции и лексика", description: "Gerund/infinitive, passive, phrasal verbs, false friends, word choice." },
    { id: "en-interview-communication", title: "Коммуникация на собеседовании", description: "Самопрезентация, уточнения, объяснение решений, code review, small talk." },
    { id: "en-tech-usage", title: "IT-лексика в контексте", description: "Термины, произношение, формальный/неформальный стиль, письменная коммуникация." },
  ],
};

export const CURATED_TOPICS: TopicDef[] = [
  { id: "javascript-core", title: "JavaScript: основы и внутренности", description: "Язык целиком: типы, замыкания, this, прототипы, модули, память и метапрограммирование.", order: 1 },
  { id: "async-event-loop", title: "Event Loop и асинхронность", description: "Промисы, async/await, очереди задач, таймеры, nextTick, отмена и ретраи — от JavaScript до Node.js.", order: 2 },
  { id: "typescript", title: "TypeScript", description: "Вся типовая система: от narrowing и generics до conditional types, strict-режима и типизации API.", order: 3 },
  { id: "browser-network-security", title: "Браузер, сети и безопасность", description: "Рендеринг, события, HTTP, куки, CORS, CSP, XSS/CSRF, производительность и доступность.", order: 4 },
  { id: "react-hooks-state", title: "React: компоненты, хуки и состояние", description: "Практический React: состояние, эффекты, формы, паттерны компонентов, тестирование и React Compiler.", order: 5 },
  { id: "react-rendering", title: "React и Next.js: рендеринг и данные", description: "Reconciliation, конкурентный React, RSC, Server Actions, кеширование и гидратация.", order: 6 },
  { id: "nextjs", title: "Next.js", description: "App Router, маршрутизация, кеш, мутации, конфигурация, деплой, proxy и безопасность.", order: 7 },
  { id: "nodejs", title: "Node.js", description: "Event loop и libuv, модули, потоки, HTTP, worker threads, память, производительность и безопасность.", order: 8 },
  { id: "backend-api-security", title: "Backend, API и безопасность", description: "HTTP/REST, контракты, auth, OAuth/OIDC, OWASP API, очереди, кеш, observability и интеграции.", order: 9 },
  { id: "sql-databases", title: "SQL и базы данных", description: "Запросы, JOIN, окна, индексы, EXPLAIN, транзакции, MVCC, Redis, MongoDB и масштабирование.", order: 10 },
  { id: "architecture-patterns", title: "Архитектура и паттерны", description: "SOLID, GoF, прикладные паттерны, архитектурные стили, DDD, интеграции и trade-offs.", order: 11 },
  { id: "system-design", title: "System design", description: "Методология, оценки и продуктовые кейсы: от ссылок и ленты до платежей и multi-tenant SaaS.", order: 12 },
  { id: "testing-quality", title: "Тестирование и качество", description: "Пирамида тестов, RTL, Playwright, API/contract-тесты, TDD, фикстуры и метрики качества.", order: 13 },
  { id: "ci-cd-release", title: "CI/CD, Docker и релизы", description: "Пайплайны, GitHub Actions, кеш и матрицы, Docker, окружения, canary/blue-green, фичефлаги, rollback.", order: 14 },
  { id: "observability-performance", title: "Observability и производительность", description: "Логи, метрики, трассировка, SLO, алерты, нагрузочные тесты, Core Web Vitals, индексы и профилирование.", order: 15 },
  { id: "css-tailwind", title: "CSS и Tailwind для Senior", description: "Tailwind v4, каскад и слои, Grid/Flexbox, container queries, современные селекторы, доступность.", order: 16 },
  { id: "english-it", title: "English for IT", description: "Грамматика и употребление для собеседований, дейликов, code review и обсуждения trade-offs.", order: 17 },
  { id: "behavioral", title: "Behavioral и самопрезентация", description: "Истории о проектах, конфликтах, ошибках, лидерстве и вопросы интервьюеру.", order: 18 },
];

const TOPIC_IDS = new Set(CURATED_TOPICS.map((topic) => topic.id));

export function getSectionDef(track: TrackId, sectionId: string): SectionDef | undefined {
  return TRACK_SECTIONS[track].find((section) => section.id === sectionId);
}

export function isValidSection(track: TrackId, sectionId: string): boolean {
  return Boolean(getSectionDef(track, sectionId));
}

export function isValidTopic(topicId: string): boolean {
  return TOPIC_IDS.has(topicId);
}

export function getTopicDef(topicId: string): TopicDef | undefined {
  return CURATED_TOPICS.find((topic) => topic.id === topicId);
}

/**
 * Кураторские темы по умолчанию для вопроса из трека и подтемы.
 * Используется при миграции существующих вопросов и как подсказка авторам нового контента.
 * Вопрос может дополнительно входить в другие темы (например, вопрос про Event Loop в браузере).
 */
export function topicsForQuestion(track: TrackId, section: string): string[] {
  switch (track) {
    case "javascript":
      return section === "js-async-promises" || section === "js-event-loop"
        ? ["javascript-core", "async-event-loop"]
        : ["javascript-core"];
    case "typescript":
      return ["typescript"];
    case "browser": {
      const topics = ["browser-network-security"];
      if (section === "web-security") topics.push("backend-api-security");
      if (section === "web-performance-a11y") topics.push("observability-performance");
      return topics;
    }
    case "react":
      return ["react-rendering", "react-concurrent", "react-server"].includes(section)
        ? ["react-rendering"]
        : ["react-hooks-state"];
    case "nextjs":
      return ["next-rendering", "next-data-caching", "next-mutations"].includes(section)
        ? ["nextjs", "react-rendering"]
        : ["nextjs"];
    case "tailwind":
      return ["css-tailwind"];
    case "nodejs": {
      const topics = ["nodejs"];
      if (section === "node-runtime-event-loop") topics.push("async-event-loop");
      if (section === "node-performance-security") topics.push("observability-performance");
      return topics;
    }
    case "backend": {
      const topics = ["backend-api-security"];
      if (section === "api-observability-scale") topics.push("observability-performance");
      return topics;
    }
    case "databases":
      return section === "db-indexes-plans" ? ["sql-databases", "observability-performance"] : ["sql-databases"];
    case "architecture":
      return ["architecture-patterns"];
    case "system-design":
      return ["system-design"];
    case "engineering": {
      const topics = ["testing-quality"];
      if (["qa-ci-pipelines", "qa-cd-release"].includes(section)) topics.push("ci-cd-release");
      if (["qa-observability", "qa-performance-quality"].includes(section)) topics.push("observability-performance");
      return topics;
    }
    case "behavioral":
      return ["behavioral"];
    case "english":
      return ["english-it"];
    default:
      return [];
  }
}
