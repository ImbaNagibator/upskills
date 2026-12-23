/** Названия треков, подтем, сквозных тем и типовые подписи контента. */
export const content: Record<string, string> = {
  // TRACKS
  "JavaScript и event loop": "JavaScript and the event loop",
  "JavaScript": "JavaScript",
  "Замыкания, прототипы, this, промисы, async/await, event loop, память и внутренние механизмы языка.":
    "Closures, prototypes, this, promises, async/await, the event loop, memory, and the language's internals.",
  "TypeScript": "TypeScript",
  "Типовая система, generics, narrowing, utility types, типизация React и API, строгий режим.":
    "Type system, generics, narrowing, utility types, typing React and APIs, strict mode.",
  "Браузер, сети и безопасность": "Browser, networking, and security",
  "Браузер и сети": "Browser and networking",
  "Рендеринг, DOM, события, HTTP, cookies, CORS, CSP, XSS/CSRF, производительность и Core Web Vitals.":
    "Rendering, DOM, events, HTTP, cookies, CORS, CSP, XSS/CSRF, performance, and Core Web Vitals.",
  "React": "React",
  "Рендеринг и reconciliation, хуки, конкурентные возможности, Server Components, Compiler, паттерны и производительность.":
    "Rendering and reconciliation, hooks, concurrent features, Server Components, Compiler, patterns, and performance.",
  "Next.js": "Next.js",
  "App Router, Server и Client Components, кеширование, Server Actions, маршрутизация, деплой и безопасность.":
    "App Router, Server and Client Components, caching, Server Actions, routing, deployment, and security.",
  "Tailwind CSS и CSS": "Tailwind CSS and CSS",
  "Tailwind и CSS": "Tailwind and CSS",
  "Tailwind v4, каскад и слои, современная вёрстка, container queries, доступность и архитектура стилей.":
    "Tailwind v4, cascade and layers, modern layout, container queries, accessibility, and style architecture.",
  "Node.js": "Node.js",
  "Event loop и libuv, потоки, buffers, worker threads, cluster, модули, ошибки, память и профилирование.":
    "Event loop and libuv, threads, buffers, worker threads, cluster, modules, errors, memory, and profiling.",
  "Backend, API и auth": "Backend, API, and auth",
  "Backend и API": "Backend and API",
  "HTTP и REST, идемпотентность, пагинация, валидация, сессии и JWT, OAuth/OIDC, rate limiting, очереди, наблюдаемость.":
    "HTTP and REST, idempotency, pagination, validation, sessions and JWT, OAuth/OIDC, rate limiting, queues, observability.",
  "Базы данных": "Databases",
  "SQL, JOIN и агрегаты, индексы, планы запросов, транзакции и MVCC, блокировки, миграции, Redis, MongoDB, масштабирование.":
    "SQL, JOINs and aggregates, indexes, query plans, transactions and MVCC, locks, migrations, Redis, MongoDB, scaling.",
  "Паттерны и архитектура": "Patterns and architecture",
  "Паттерны": "Patterns",
  "GoF-паттерны в TypeScript, архитектурные стили, SOLID, DDD, монолиты и микросервисы, надёжность и интеграции.":
    "GoF patterns in TypeScript, architectural styles, SOLID, DDD, monoliths and microservices, reliability, and integrations.",
  "System design": "System design",
  "Полный цикл проектирования продукта: требования, оценки, данные, API, клиент, кеши, очереди, отказоустойчивость.":
    "The full product design cycle: requirements, estimates, data, APIs, client, caches, queues, resilience.",
  "Тестирование, CI/CD и observability": "Testing, CI/CD, and observability",
  "Инженерия": "Engineering",
  "Пирамида тестов, RTL и Playwright, CI/CD, Docker, логи, метрики, трейсы, фичефлаги и деплой-стратегии.":
    "Test pyramid, RTL and Playwright, CI/CD, Docker, logs, metrics, traces, feature flags, and deployment strategies.",
  "Behavioral и разбор проекта": "Behavioral and project deep dive",
  "Behavioral": "Behavioral",
  "Истории о конфликтах, сроках, инцидентах и лидерстве: STAR, глубина проекта и вопросы к интервьюеру.":
    "Stories about conflicts, deadlines, incidents, and leadership: STAR, project depth, and questions for the interviewer.",
  "English for IT": "English for IT",
  "English": "English",
  "Грамматика и лексика для технических собеседований, дейликов, code review и обсуждения trade-offs.":
    "Grammar and vocabulary for technical interviews, standups, code reviews, and discussing trade-offs.",

  // TRACK_SECTIONS: JavaScript
  "Основы языка и типы": "Language fundamentals and types",
  "Типы, приведение, равенство, NaN, Symbol, BigInt.": "Types, coercion, equality, NaN, Symbol, BigInt.",
  "Scope, hoisting и замыкания": "Scope, hoisting, and closures",
  "Лексическое окружение, var/let/const, замыкания.": "Lexical environment, var/let/const, closures.",
  "Функции и this": "Functions and this",
  "this, call/apply/bind, стрелочные функции, аргументы.": "this, call/apply/bind, arrow functions, arguments.",
  "Объекты, прототипы и классы": "Objects, prototypes, and classes",
  "Прототипная цепочка, дескрипторы, классы, приватные поля.":
    "Prototype chain, property descriptors, classes, private fields.",
  "Промисы, async/await и отмена": "Promises, async/await, and cancellation",
  "Состояния промисов, цепочки, ошибки, AbortController, ретраи.":
    "Promise states, chaining, errors, AbortController, retries.",
  "Event loop и планирование": "Event loop and scheduling",
  "Очереди задач, микрозадачи, таймеры, nextTick, порядок вывода.":
    "Task queues, microtasks, timers, nextTick, output order.",
  "Модули, итераторы и генераторы": "Modules, iterators, and generators",
  "ESM/CJS, протоколы итерации, генераторы, async iterators.":
    "ESM/CJS, iteration protocols, generators, async iterators.",
  "Ошибки, память и метапрограммирование": "Errors, memory, and metaprogramming",
  "Обработка ошибок, GC, WeakMap, Proxy/Reflect.": "Error handling, GC, WeakMap, Proxy/Reflect.",

  // TRACK_SECTIONS: TypeScript
  "Базовые типы и объединения": "Primitive types and unions",
  "any/unknown/never/void, union и intersection, литералы.": "any/unknown/never/void, unions and intersections, literals.",
  "Narrowing и type guards": "Narrowing and type guards",
  "Сужение типов, discriminated unions, predicates, assertions.":
    "Type narrowing, discriminated unions, predicates, assertions.",
  "Generics": "Generics",
  "Ограничения, inference, keyof, значения по умолчанию.": "Constraints, inference, keyof, default type arguments.",
  "Продвинутые типы": "Advanced types",
  "Conditional, mapped, template literal, infer, рекурсивные типы.":
    "Conditional, mapped, template literal, infer, recursive types.",
  "Объектные типы и utility types": "Object types and utility types",
  "interface vs type, Partial/Pick/Omit, Record, satisfies, assertions.":
    "interface vs type, Partial/Pick/Omit, Record, satisfies, assertions.",
  "Компилятор, конфигурация и runtime": "Compiler, configuration, and runtime",
  "strict-флаги, .d.ts, модули, TypeScript 7, type stripping, схемы.":
    "strict flags, .d.ts, modules, TypeScript 7, type stripping, schemas.",
  "Паттерны типизации API и React": "API and React typing patterns",
  "Branded types, типизация пропсов, событий, ошибок и контрактов.":
    "Branded types, typing props, events, errors, and contracts.",

  // TRACK_SECTIONS: Browser
  "Рендеринг и DOM": "Rendering and the DOM",
  "Критический путь, DOM-дерево, layout, paint, reflow.": "Critical rendering path, DOM tree, layout, paint, reflow.",
  "События и наблюдатели": "Events and observers",
  "Всплытие, делегирование, passive, Intersection/ResizeObserver.":
    "Bubbling, delegation, passive listeners, Intersection/ResizeObserver.",
  "HTTP, HTTPS и кеширование": "HTTP, HTTPS, and caching",
  "HTTP/1.1–3, заголовки, коды, TLS, Cache-Control, ETag.": "HTTP/1.1–3, headers, status codes, TLS, Cache-Control, ETag.",
  "Хранилища, куки и приватность": "Storage, cookies, and privacy",
  "Cookies, localStorage, IndexedDB, квоты, third-party cookies.": "Cookies, localStorage, IndexedDB, quotas, third-party cookies.",
  "Безопасность веба": "Web security",
  "CORS, CSP, XSS, CSRF, clickjacking, same-origin policy.": "CORS, CSP, XSS, CSRF, clickjacking, same-origin policy.",
  "Сеть, fetch и realtime": "Networking, fetch, and realtime",
  "Fetch, AbortController, WebSocket, SSE, Web Workers, Service Worker.":
    "Fetch, AbortController, WebSocket, SSE, Web Workers, Service Worker.",
  "Производительность и доступность": "Performance and accessibility",
  "Core Web Vitals, загрузка ресурсов, шрифты, a11y, bfcache.": "Core Web Vitals, resource loading, fonts, a11y, bfcache.",

  // TRACK_SECTIONS: React
  "Компоненты, JSX и состояние": "Components, JSX, and state",
  "JSX, props, state, списки и ключи, композиция.": "JSX, props, state, lists and keys, composition.",
  "Хуки": "Hooks",
  "useState, useEffect, useRef, useMemo, useContext, useReducer, кастомные хуки.":
    "useState, useEffect, useRef, useMemo, useContext, useReducer, custom hooks.",
  "Формы, события и границы ошибок": "Forms, events, and error boundaries",
  "Controlled/uncontrolled, события, порталы, error boundaries.":
    "Controlled/uncontrolled, events, portals, error boundaries.",
  "Рендеринг, reconciliation и производительность": "Rendering, reconciliation, and performance",
  "Fiber, батчинг, ключи, memo, профилирование, виртуализация.": "Fiber, batching, keys, memo, profiling, virtualization.",
  "Конкурентный React": "Concurrent React",
  "Transitions, useDeferredValue, Suspense, lazy, Activity.": "Transitions, useDeferredValue, Suspense, lazy, Activity.",
  "Server Components и Actions": "Server Components and Actions",
  "RSC, Client boundary, Actions, useActionState, useOptimistic, гидратация.":
    "RSC, Client boundary, Actions, useActionState, useOptimistic, hydration.",
  "Паттерны, состояние, тесты и Compiler": "Patterns, state, testing, and Compiler",
  "Compound components, state management, RTL, a11y, React Compiler.":
    "Compound components, state management, RTL, a11y, React Compiler.",

  // TRACK_SECTIONS: Next.js
  "Маршрутизация и App Router": "Routing and the App Router",
  "Файловые конвенции, layouts, params/searchParams, Link, навигация.":
    "File conventions, layouts, params/searchParams, Link, navigation.",
  "Server и Client Components": "Server and Client Components",
  "Границы client, RSC, streaming, Suspense, гидратация.": "Client boundaries, RSC, streaming, Suspense, hydration.",
  "Данные и кеширование": "Data and caching",
  "Data fetching, слои кеша, Cache Components, use cache, revalidate.":
    "Data fetching, cache layers, Cache Components, use cache, revalidate.",
  "Server Actions и Route Handlers": "Server Actions and Route Handlers",
  "Мутации, формы, безопасность действий, auth-проверки, ошибки.":
    "Mutations, forms, action security, auth checks, error handling.",
  "Конфигурация, SEO и деплой": "Configuration, SEO, and deployment",
  "Metadata, изображения, шрифты, static export, self-hosting, observability.":
    "Metadata, images, fonts, static export, self-hosting, observability.",
  "Proxy, auth и безопасность": "Proxy, auth, and security",
  "proxy.ts, защита маршрутов, секреты, XSS, безопасность зависимостей.":
    "proxy.ts, route protection, secrets, XSS, dependency security.",
  "Миграция, тестирование и антипаттерны": "Migration, testing, and anti-patterns",
  "Pages Router → App, тестирование, типичные ошибки, изменения Next.js 16.":
    "Pages Router → App, testing, common mistakes, Next.js 16 changes.",

  // TRACK_SECTIONS: Tailwind
  "Tailwind v4: основы и конфигурация": "Tailwind v4: fundamentals and configuration",
  "Сканирование, CSS-first @theme, @utility, @custom-variant.":
    "Scanning, CSS-first @theme, @utility, @custom-variant.",
  "Каскад, слои и организация стилей": "Cascade, layers, and style organization",
  "Specificity, @layer, !important, @apply vs компоненты.": "Specificity, @layer, !important, @apply vs components.",
  "Layout: Grid, Flexbox и современные возможности": "Layout: Grid, Flexbox, and modern features",
  "Grid, flex, logical properties, container queries.": "Grid, flex, logical properties, container queries.",
  "Адаптивность и типографика": "Responsiveness and typography",
  "Mobile-first, breakpoints, clamp(), fluid type, контейнеры.": "Mobile-first, breakpoints, clamp(), fluid type, containers.",
  "Селекторы и современный CSS": "Selectors and modern CSS",
  ":has(), :is(), :where(), nesting, @property, data-/aria-варианты.":
    ":has(), :is(), :where(), nesting, @property, data-/aria variants.",
  "Цвет, анимации и эффекты": "Color, animation, and effects",
  "oklch, color-mix, градиенты, transitions, view transitions.":
    "oklch, color-mix, gradients, transitions, view transitions.",
  "Доступность и состояния": "Accessibility and states",
  "focus-visible, контраст, prefers-reduced-motion, sr-only, состояния.":
    "focus-visible, contrast, prefers-reduced-motion, sr-only, states.",
  "Архитектура Tailwind в большом приложении": "Tailwind architecture in a large application",
  "Динамические классы, CVA, RSC, производительность, размер CSS.":
    "Dynamic classes, CVA, RSC, performance, CSS bundle size.",

  // TRACK_SECTIONS: Node.js
  "Runtime, event loop и libuv": "Runtime, event loop, and libuv",
  "Фазы event loop, nextTick, микрозадачи, thread pool.": "Event loop phases, nextTick, microtasks, thread pool.",
  "Модули, TypeScript и инструменты": "Modules, TypeScript, and tooling",
  "ESM/CJS, exports, type stripping, встроенный test runner.": "ESM/CJS, exports, type stripping, built-in test runner.",
  "Асинхронность, ошибки и контекст": "Async, errors, and context",
  "AsyncLocalStorage, обработка ошибок, fetch/undici, AbortController.":
    "AsyncLocalStorage, error handling, fetch/undici, AbortController.",
  "Буферы и потоки": "Buffers and streams",
  "Buffer, Readable/Writable/Transform, backpressure, pipeline.":
    "Buffer, Readable/Writable/Transform, backpressure, pipeline.",
  "Файлы, HTTP и жизненный цикл сервера": "Files, HTTP, and server lifecycle",
  "fs, HTTP-сервер, таймауты, graceful shutdown, сигналы.": "fs, HTTP server, timeouts, graceful shutdown, signals.",
  "Worker threads, cluster и масштабирование": "Worker threads, cluster, and scaling",
  "CPU-bound задачи, cluster, child_process, stateless-подход.":
    "CPU-bound tasks, cluster, child_process, stateless approach.",
  "Память, производительность и безопасность": "Memory, performance, and security",
  "Утечки, профилирование, ReDoS, prototype pollution, кеши, архитектура.":
    "Leaks, profiling, ReDoS, prototype pollution, caches, architecture.",

  // TRACK_SECTIONS: Backend
  "HTTP, REST и контракты": "HTTP, REST, and contracts",
  "Методы, коды, заголовки, версионирование, формат ошибок.":
    "Methods, status codes, headers, versioning, error format.",
  "Паттерны API": "API patterns",
  "Пагинация, идемпотентность, кеширование, rate limiting, webhooks, realtime.":
    "Pagination, idempotency, caching, rate limiting, webhooks, realtime.",
  "Аутентификация": "Authentication",
  "Пароли, сессии, JWT, refresh, OAuth/OIDC, PKCE, SSO.": "Passwords, sessions, JWT, refresh, OAuth/OIDC, PKCE, SSO.",
  "Авторизация и безопасность API": "Authorization and API security",
  "RBAC/ABAC, IDOR/BOLA, OWASP API, инъекции, SSRF, multi-tenancy.":
    "RBAC/ABAC, IDOR/BOLA, OWASP API, injections, SSRF, multi-tenancy.",
  "Очереди, фоновые задачи и кеш": "Queues, background jobs, and caching",
  "At-least-once, outbox, DLQ, Redis, инвалидация кеша.": "At-least-once, outbox, DLQ, Redis, cache invalidation.",
  "Observability и масштабирование": "Observability and scaling",
  "Логи, метрики, трассировка, graceful shutdown, stateless, multi-region.":
    "Logs, metrics, tracing, graceful shutdown, stateless, multi-region.",
  "Архитектура API и интеграции": "API architecture and integrations",
  "REST vs GraphQL vs tRPC, BFF, gateway, эволюция контрактов.":
    "REST vs GraphQL vs tRPC, BFF, gateway, contract evolution.",

  // TRACK_SECTIONS: Databases
  "SQL: JOIN, агрегаты и NULL": "SQL: JOINs, aggregates, and NULL",
  "Реляционная модель, ключи, JOIN, GROUP BY, NULL.": "Relational model, keys, JOIN, GROUP BY, NULL.",
  "Продвинутый SQL": "Advanced SQL",
  "CTE, оконные функции, UPSERT, JSONB, массивы, даты, views.":
    "CTEs, window functions, UPSERT, JSONB, arrays, dates, views.",
  "Моделирование данных": "Data modeling",
  "Нормализация, денормализация, ограничения, выбор типов.":
    "Normalization, denormalization, constraints, type selection.",
  "Индексы и планы запросов": "Indexes and query plans",
  "B-tree, составные индексы, EXPLAIN, статистика, полнотекстовый поиск.":
    "B-tree, composite indexes, EXPLAIN, statistics, full-text search.",
  "Транзакции, MVCC и блокировки": "Transactions, MVCC, and locks",
  "ACID, уровни изоляции, аномалии, deadlocks, оптимистичные блокировки.":
    "ACID, isolation levels, anomalies, deadlocks, optimistic locking.",
  "Масштабирование и распределённые данные": "Scaling and distributed data",
  "Репликация, шардирование, партиционирование, CAP/PACELC, пулы соединений.":
    "Replication, sharding, partitioning, CAP/PACELC, connection pools.",
  "Redis, MongoDB и выбор хранилища": "Redis, MongoDB, and storage selection",
  "Структуры Redis, eviction, кеш-паттерны, документные БД, pgvector.":
    "Redis data structures, eviction, caching patterns, document databases, pgvector.",

  // TRACK_SECTIONS: Architecture
  "Принципы проектирования": "Design principles",
  "SOLID, DRY/KISS/YAGNI, связность, композиция vs наследование.":
    "SOLID, DRY/KISS/YAGNI, cohesion, composition vs inheritance.",
  "Порождающие паттерны": "Creational patterns",
  "Factory Method, Abstract Factory, Builder, Prototype, Singleton.":
    "Factory Method, Abstract Factory, Builder, Prototype, Singleton.",
  "Структурные паттерны": "Structural patterns",
  "Adapter, Decorator, Facade, Proxy, Composite, Bridge.": "Adapter, Decorator, Facade, Proxy, Composite, Bridge.",
  "Поведенческие паттерны": "Behavioral patterns",
  "Strategy, Observer, Command, State, Chain of Responsibility и другие.":
    "Strategy, Observer, Command, State, Chain of Responsibility, and more.",
  "Прикладные паттерны": "Application patterns",
  "Repository, DI, Middleware, State Machine, Retry, Outbox, Saga, CQRS.":
    "Repository, DI, Middleware, State Machine, Retry, Outbox, Saga, CQRS.",
  "Архитектурные стили": "Architectural styles",
  "Слоистая, гексагональная, чистая, событийная, монолит vs микросервисы.":
    "Layered, hexagonal, clean, event-driven, monolith vs microservices.",
  "Интеграции и архитектурные решения": "Integrations and architectural decisions",
  "Контракты, согласованность, идемпотентность, эволюция схем, ADR, trade-offs.":
    "Contracts, consistency, idempotency, schema evolution, ADRs, trade-offs.",

  // TRACK_SECTIONS: System design
  "Методология system design": "System design methodology",
  "Требования, оценки, QPS, хранилище, trade-offs, структура ответа.":
    "Requirements, estimates, QPS, storage, trade-offs, answer structure.",
  "Веб-продукты и сервисы": "Web products and services",
  "Ссылки, лента, комментарии, поиск, каталог, бронирование, оплата.":
    "URL shortener, feed, comments, search, catalog, booking, payments.",
  "Realtime и совместная работа": "Realtime and collaboration",
  "Чат, presence, совместное редактирование, live-дашборды, уведомления.":
    "Chat, presence, collaborative editing, live dashboards, notifications.",
  "Данные, ленты и аналитика": "Data, feeds, and analytics",
  "События, аналитика, рекомендации, индексация, файловая синхронизация.":
    "Events, analytics, recommendations, indexing, file sync.",
  "Платформы и multi-tenant": "Platforms and multi-tenancy",
  "SaaS, фичефлаги, эксперименты, API gateway, auth, rate limiting.":
    "SaaS, feature flags, experiments, API gateway, auth, rate limiting.",
  "Медиа, гео и доставка": "Media, geo, and delivery",
  "Изображения/видео, CDN, email/push, link preview, геопоиск.":
    "Images/video, CDN, email/push, link preview, geo search.",
  "Надёжность и масштабирование": "Reliability and scaling",
  "Кеши, очереди, идемпотентность, отказоустойчивость, миграции.":
    "Caches, queues, idempotency, fault tolerance, migrations.",

  // TRACK_SECTIONS: Engineering
  "Пирамида тестов и unit/integration": "Test pyramid and unit/integration",
  "Стратегия тестирования, поведение vs реализация, фикстуры, coverage.":
    "Testing strategy, behavior vs implementation, fixtures, coverage.",
  "Frontend-тесты: RTL, Playwright, a11y": "Frontend testing: RTL, Playwright, a11y",
  "Компонентные и e2e-тесты, userEvent, визуальные тесты, flaky.":
    "Component and e2e tests, userEvent, visual tests, flaky tests.",
  "API, контрактные тесты и TDD": "API, contract testing, and TDD",
  "Тестирование API, contract testing, моки, TDD.": "API testing, contract testing, mocks, TDD.",
  "CI-пайплайны и GitHub Actions": "CI pipelines and GitHub Actions",
  "Этапы CI, кеш, матрицы, параллелизм, обязательные проверки, секреты.":
    "CI stages, caching, matrices, parallelism, required checks, secrets.",
  "CD, Docker и релизы": "CD, Docker, and releases",
  "Docker, окружения, canary/blue-green, feature flags, rollback, миграции.":
    "Docker, environments, canary/blue-green, feature flags, rollback, migrations.",
  "Git, ветвление и code review": "Git, branching, and code review",
  "Trunk-based, GitFlow, маленькие PR, ревью, релизные ветки, monorepo.":
    "Trunk-based, GitFlow, small PRs, reviews, release branches, monorepo.",
  "Observability: логи, метрики, трейсы": "Observability: logs, metrics, traces",
  "Structured logs, RED/USE, OpenTelemetry, SLO, алерты, инциденты.":
    "Structured logs, RED/USE, OpenTelemetry, SLOs, alerts, incidents.",
  "Производительность и качество": "Performance and quality",
  "Нагрузочные тесты, Core Web Vitals, бюджеты, Lighthouse CI, code quality.":
    "Load testing, Core Web Vitals, budgets, Lighthouse CI, code quality.",

  // TRACK_SECTIONS: Behavioral
  "Самопрезентация и мотивация": "Self-presentation and motivation",
  "Рассказ о себе, путь в профессии, вопросы интервьюеру.":
    "Tell me about yourself, career path, questions for the interviewer.",
  "Проекты и влияние": "Projects and impact",
  "Сложные проекты, достижения, измеримый результат, trade-offs.":
    "Complex projects, achievements, measurable results, trade-offs.",
  "Конфликты, ошибки и инциденты": "Conflicts, mistakes, and incidents",
  "Несогласие, обратная связь, ошибки, postmortem.": "Disagreement, feedback, mistakes, postmortems.",
  "Лидерство, менторство и рост": "Leadership, mentoring, and growth",
  "Менторинг, code review, приоритизация, неопределённость, обучение.":
    "Mentoring, code review, prioritization, ambiguity, learning.",

  // TRACK_SECTIONS: English
  "Времена и аспекты": "Tenses and aspects",
  "Present/Past/Future, Perfect, Continuous в рабочих ситуациях.":
    "Present/Past/Future, Perfect, Continuous in work situations.",
  "Модальные глаголы и условные предложения": "Modal verbs and conditionals",
  "Вежливые просьбы, can/could/should, conditionals.": "Polite requests, can/could/should, conditionals.",
  "Существительные, артикли и количество": "Nouns, articles, and quantity",
  "a/an/the, исчисляемые/неисчисляемые, местоимения, quantifiers.":
    "a/an/the, countable/uncountable nouns, pronouns, quantifiers.",
  "Предлоги и связки": "Prepositions and connectors",
  "in/on/at, since/for/during, linking words, relative clauses.":
    "in/on/at, since/for/during, linking words, relative clauses.",
  "Глагольные конструкции и лексика": "Verb patterns and vocabulary",
  "Gerund/infinitive, passive, phrasal verbs, false friends, word choice.":
    "Gerund/infinitive, passive, phrasal verbs, false friends, word choice.",
  "Коммуникация на собеседовании": "Interview communication",
  "Самопрезентация, уточнения, объяснение решений, code review, small talk.":
    "Self-presentation, clarifying questions, explaining decisions, code review, small talk.",
  "IT-лексика в контексте": "IT vocabulary in context",
  "Термины, произношение, формальный/неформальный стиль, письменная коммуникация.":
    "Terminology, pronunciation, formal/informal style, written communication.",

  // CURATED_TOPICS
  "JavaScript: основы и внутренности": "JavaScript: fundamentals and internals",
  "Язык целиком: типы, замыкания, this, прототипы, модули, память и метапрограммирование.":
    "The whole language: types, closures, this, prototypes, modules, memory, and metaprogramming.",
  "Event Loop и асинхронность": "Event Loop and asynchrony",
  "Промисы, async/await, очереди задач, таймеры, nextTick, отмена и ретраи — от JavaScript до Node.js.":
    "Promises, async/await, task queues, timers, nextTick, cancellation, and retries — from JavaScript to Node.js.",
  "Вся типовая система: от narrowing и generics до conditional types, strict-режима и типизации API.":
    "The entire type system: from narrowing and generics to conditional types, strict mode, and API typing.",
  "Рендеринг, события, HTTP, куки, CORS, CSP, XSS/CSRF, производительность и доступность.":
    "Rendering, events, HTTP, cookies, CORS, CSP, XSS/CSRF, performance, and accessibility.",
  "React: компоненты, хуки и состояние": "React: components, hooks, and state",
  "Практический React: состояние, эффекты, формы, паттерны компонентов, тестирование и React Compiler.":
    "Practical React: state, effects, forms, component patterns, testing, and React Compiler.",
  "React и Next.js: рендеринг и данные": "React and Next.js: rendering and data",
  "Reconciliation, конкурентный React, RSC, Server Actions, кеширование и гидратация.":
    "Reconciliation, concurrent React, RSC, Server Actions, caching, and hydration.",
  "App Router, маршрутизация, кеш, мутации, конфигурация, деплой, proxy и безопасность.":
    "App Router, routing, caching, mutations, configuration, deployment, proxy, and security.",
  "Event loop и libuv, модули, потоки, HTTP, worker threads, память, производительность и безопасность.":
    "Event loop and libuv, modules, streams, HTTP, worker threads, memory, performance, and security.",
  "Backend, API и безопасность": "Backend, API, and security",
  "HTTP/REST, контракты, auth, OAuth/OIDC, OWASP API, очереди, кеш, observability и интеграции.":
    "HTTP/REST, contracts, auth, OAuth/OIDC, OWASP API, queues, caching, observability, and integrations.",
  "SQL и базы данных": "SQL and databases",
  "Запросы, JOIN, окна, индексы, EXPLAIN, транзакции, MVCC, Redis, MongoDB и масштабирование.":
    "Queries, JOINs, windows, indexes, EXPLAIN, transactions, MVCC, Redis, MongoDB, and scaling.",
  "Архитектура и паттерны": "Architecture and patterns",
  "SOLID, GoF, прикладные паттерны, архитектурные стили, DDD, интеграции и trade-offs.":
    "SOLID, GoF, application patterns, architectural styles, DDD, integrations, and trade-offs.",
  "Методология, оценки и продуктовые кейсы: от ссылок и ленты до платежей и multi-tenant SaaS.":
    "Methodology, estimates, and product case studies: from URL shorteners and feeds to payments and multi-tenant SaaS.",
  "Тестирование и качество": "Testing and quality",
  "Пирамида тестов, RTL, Playwright, API/contract-тесты, TDD, фикстуры и метрики качества.":
    "Test pyramid, RTL, Playwright, API/contract tests, TDD, fixtures, and quality metrics.",
  "CI/CD, Docker и релизы": "CI/CD, Docker, and releases",
  "Пайплайны, GitHub Actions, кеш и матрицы, Docker, окружения, canary/blue-green, фичефлаги, rollback.":
    "Pipelines, GitHub Actions, caching and matrices, Docker, environments, canary/blue-green, feature flags, rollback.",
  "Observability и производительность": "Observability and performance",
  "Логи, метрики, трассировка, SLO, алерты, нагрузочные тесты, Core Web Vitals, индексы и профилирование.":
    "Logs, metrics, tracing, SLOs, alerts, load testing, Core Web Vitals, indexes, and profiling.",
  "CSS и Tailwind для Senior": "CSS and Tailwind for Senior engineers",
  "Tailwind v4, каскад и слои, Grid/Flexbox, container queries, современные селекторы, доступность.":
    "Tailwind v4, cascade and layers, Grid/Flexbox, container queries, modern selectors, accessibility.",
  "Грамматика и употребление для собеседований, дейликов, code review и обсуждения trade-offs.":
    "Grammar and usage for interviews, standups, code reviews, and discussing trade-offs.",
  "Behavioral и самопрезентация": "Behavioral and self-presentation",
  "Истории о проектах, конфликтах, ошибках, лидерстве и вопросы интервьюеру.":
    "Stories about projects, conflicts, mistakes, leadership, and questions for the interviewer.",
};
