# План расширения базы до 1340 вопросов

Сгенерировано из текущего контента. Новых вопросов: **863**, итог: **1340**.

Цели по грейдам (итоговые): технические треки — 20 Junior / 40 Middle / 40 Senior; English — 25/38/37; Behavioral — 8/16/16.
Новые вопросы генерируются строго по таблицам ниже: файл = `content/questions/<track>/<section>.json`, массив JSON, в каждом вопросе обязательны `section` и `topics` (см. колонку «Темы»).

## Сводка

| Трек | Было | + Junior | + Middle | + Senior | + Всего | Станет |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| javascript | 60 | 20 | 17 | 3 | 40 | 100 |
| typescript | 28 | 20 | 29 | 23 | 72 | 100 |
| browser | 32 | 20 | 28 | 20 | 68 | 100 |
| react | 55 | 20 | 22 | 3 | 45 | 100 |
| nextjs | 36 | 20 | 30 | 14 | 64 | 100 |
| tailwind | 18 | 20 | 33 | 29 | 82 | 100 |
| nodejs | 40 | 20 | 26 | 14 | 60 | 100 |
| backend | 38 | 20 | 26 | 16 | 62 | 100 |
| databases | 48 | 20 | 23 | 9 | 52 | 100 |
| architecture | 36 | 20 | 30 | 14 | 64 | 100 |
| system-design | 22 | 20 | 35 | 23 | 78 | 100 |
| engineering | 28 | 20 | 31 | 21 | 72 | 100 |
| behavioral | 12 | 8 | 11 | 9 | 28 | 40 |
| english | 24 | 25 | 26 | 25 | 76 | 100 |
| **Итого** | **477** | **273** | **367** | **223** | **863** | **1340** |

## Волна 1. Ядро: JavaScript, TypeScript, React, Next.js

### javascript: +40 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/javascript/js-basics.json` | Основы языка и типы | 0 | 3 | 0 | 3 | 12 (уже 9) | javascript-core |
| `content/questions/javascript/js-scope-closures.json` | Scope, hoisting и замыкания | 6 | 3 | 0 | 9 | 12 (уже 3) | javascript-core |
| `content/questions/javascript/js-functions-this.json` | Функции и this | 4 | 3 | 0 | 7 | 11 (уже 4) | javascript-core |
| `content/questions/javascript/js-objects-prototypes.json` | Объекты, прототипы и классы | 2 | 3 | 0 | 5 | 11 (уже 6) | javascript-core |
| `content/questions/javascript/js-async-promises.json` | Промисы, async/await и отмена | 0 | 0 | 0 | 0 | 21 (уже 21) | javascript-core, async-event-loop |
| `content/questions/javascript/js-event-loop.json` | Event loop и планирование | 0 | 1 | 1 | 2 | 11 (уже 9) | javascript-core, async-event-loop |
| `content/questions/javascript/js-modules-iterators.json` | Модули, итераторы и генераторы | 4 | 2 | 1 | 7 | 11 (уже 4) | javascript-core |
| `content/questions/javascript/js-errors-memory.json` | Ошибки, память и метапрограммирование | 4 | 2 | 1 | 7 | 11 (уже 4) | javascript-core |

### typescript: +72 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/typescript/ts-basics-types.json` | Базовые типы и объединения | 2 | 4 | 3 | 9 | 15 (уже 6) | typescript |
| `content/questions/typescript/ts-narrowing.json` | Narrowing и type guards | 6 | 4 | 3 | 13 | 15 (уже 2) | typescript |
| `content/questions/typescript/ts-generics.json` | Generics | 3 | 4 | 3 | 10 | 14 (уже 4) | typescript |
| `content/questions/typescript/ts-advanced-types.json` | Продвинутые типы | 3 | 4 | 3 | 10 | 14 (уже 4) | typescript |
| `content/questions/typescript/ts-objects-utility.json` | Объектные типы и utility types | 1 | 5 | 3 | 9 | 14 (уже 5) | typescript |
| `content/questions/typescript/ts-config-runtime.json` | Компилятор, конфигурация и runtime | 2 | 4 | 4 | 10 | 14 (уже 4) | typescript |
| `content/questions/typescript/ts-patterns-api.json` | Паттерны типизации API и React | 3 | 4 | 4 | 11 | 14 (уже 3) | typescript |

### react: +45 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/react/react-fundamentals.json` | Компоненты, JSX и состояние | 4 | 4 | 0 | 8 | 14 (уже 6) | react-hooks-state |
| `content/questions/react/react-hooks.json` | Хуки | 0 | 0 | 0 | 0 | 17 (уже 17) | react-hooks-state |
| `content/questions/react/react-forms-events.json` | Формы, события и границы ошибок | 4 | 4 | 0 | 8 | 14 (уже 6) | react-hooks-state |
| `content/questions/react/react-rendering.json` | Рендеринг, reconciliation и производительность | 1 | 4 | 0 | 5 | 14 (уже 9) | react-rendering |
| `content/questions/react/react-concurrent.json` | Конкурентный React | 3 | 3 | 1 | 7 | 14 (уже 7) | react-rendering |
| `content/questions/react/react-server.json` | Server Components и Actions | 6 | 3 | 1 | 10 | 14 (уже 4) | react-rendering |
| `content/questions/react/react-patterns-quality.json` | Паттерны, состояние, тесты и Compiler | 2 | 4 | 1 | 7 | 13 (уже 6) | react-hooks-state |

### nextjs: +64 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/nextjs/next-routing.json` | Маршрутизация и App Router | 2 | 4 | 2 | 8 | 15 (уже 7) | nextjs |
| `content/questions/nextjs/next-rendering.json` | Server и Client Components | 4 | 4 | 2 | 10 | 15 (уже 5) | nextjs, react-rendering |
| `content/questions/nextjs/next-data-caching.json` | Данные и кеширование | 2 | 4 | 2 | 8 | 14 (уже 6) | nextjs, react-rendering |
| `content/questions/nextjs/next-mutations.json` | Server Actions и Route Handlers | 4 | 4 | 2 | 10 | 14 (уже 4) | nextjs, react-rendering |
| `content/questions/nextjs/next-config-deploy.json` | Конфигурация, SEO и деплой | 1 | 4 | 2 | 7 | 14 (уже 7) | nextjs |
| `content/questions/nextjs/next-security-proxy.json` | Proxy, auth и безопасность | 3 | 5 | 2 | 10 | 14 (уже 4) | nextjs |
| `content/questions/nextjs/next-migration-testing.json` | Миграция, тестирование и антипаттерны | 4 | 5 | 2 | 11 | 14 (уже 3) | nextjs |

## Волна 2. Платформа: Браузер, Tailwind/CSS, Node.js, Backend

### browser: +68 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/browser/web-rendering.json` | Рендеринг и DOM | 6 | 4 | 2 | 12 | 15 (уже 3) | browser-network-security |
| `content/questions/browser/web-events-dom.json` | События и наблюдатели | 3 | 4 | 3 | 10 | 15 (уже 5) | browser-network-security |
| `content/questions/browser/web-http.json` | HTTP, HTTPS и кеширование | 2 | 4 | 3 | 9 | 14 (уже 5) | browser-network-security |
| `content/questions/browser/web-storage-privacy.json` | Хранилища, куки и приватность | 3 | 4 | 3 | 10 | 14 (уже 4) | browser-network-security |
| `content/questions/browser/web-security.json` | Безопасность веба | 0 | 4 | 3 | 7 | 14 (уже 7) | browser-network-security, backend-api-security |
| `content/questions/browser/web-network-realtime.json` | Сеть, fetch и realtime | 3 | 4 | 3 | 10 | 14 (уже 4) | browser-network-security |
| `content/questions/browser/web-performance-a11y.json` | Производительность и доступность | 3 | 4 | 3 | 10 | 14 (уже 4) | browser-network-security, observability-performance |

### tailwind: +82 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/tailwind/css-tailwind-core.json` | Tailwind v4: основы и конфигурация | 1 | 4 | 3 | 8 | 13 (уже 5) | css-tailwind |
| `content/questions/tailwind/css-cascade-layers.json` | Каскад, слои и организация стилей | 3 | 4 | 3 | 10 | 13 (уже 3) | css-tailwind |
| `content/questions/tailwind/css-layout.json` | Layout: Grid, Flexbox и современные возможности | 3 | 5 | 3 | 11 | 13 (уже 2) | css-tailwind |
| `content/questions/tailwind/css-responsive.json` | Адаптивность и типографика | 3 | 4 | 4 | 11 | 13 (уже 2) | css-tailwind |
| `content/questions/tailwind/css-modern-selectors.json` | Селекторы и современный CSS | 2 | 4 | 4 | 10 | 12 (уже 2) | css-tailwind |
| `content/questions/tailwind/css-visual-effects.json` | Цвет, анимации и эффекты | 2 | 4 | 4 | 10 | 12 (уже 2) | css-tailwind |
| `content/questions/tailwind/css-accessibility.json` | Доступность и состояния | 4 | 4 | 4 | 12 | 12 (уже 0) | css-tailwind |
| `content/questions/tailwind/css-tailwind-architecture.json` | Архитектура Tailwind в большом приложении | 2 | 4 | 4 | 10 | 12 (уже 2) | css-tailwind |

### nodejs: +60 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/nodejs/node-runtime-event-loop.json` | Runtime, event loop и libuv | 1 | 4 | 2 | 7 | 15 (уже 8) | nodejs, async-event-loop |
| `content/questions/nodejs/node-modules-tooling.json` | Модули, TypeScript и инструменты | 4 | 4 | 2 | 10 | 15 (уже 5) | nodejs |
| `content/questions/nodejs/node-async-errors.json` | Асинхронность, ошибки и контекст | 4 | 4 | 2 | 10 | 14 (уже 4) | nodejs |
| `content/questions/nodejs/node-buffers-streams.json` | Буферы и потоки | 4 | 4 | 2 | 10 | 14 (уже 4) | nodejs |
| `content/questions/nodejs/node-fs-http.json` | Файлы, HTTP и жизненный цикл сервера | 3 | 5 | 2 | 10 | 14 (уже 4) | nodejs |
| `content/questions/nodejs/node-workers-scaling.json` | Worker threads, cluster и масштабирование | 4 | 5 | 2 | 11 | 14 (уже 3) | nodejs |
| `content/questions/nodejs/node-performance-security.json` | Память, производительность и безопасность | 0 | 0 | 2 | 2 | 14 (уже 12) | nodejs, observability-performance |

### backend: +62 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/backend/api-http-rest.json` | HTTP, REST и контракты | 0 | 3 | 2 | 5 | 15 (уже 10) | backend-api-security |
| `content/questions/backend/api-design-patterns.json` | Паттерны API | 1 | 4 | 2 | 7 | 15 (уже 8) | backend-api-security |
| `content/questions/backend/api-auth.json` | Аутентификация | 3 | 4 | 2 | 9 | 14 (уже 5) | backend-api-security |
| `content/questions/backend/api-security.json` | Авторизация и безопасность API | 0 | 2 | 2 | 4 | 14 (уже 10) | backend-api-security |
| `content/questions/backend/api-queues-caching.json` | Очереди, фоновые задачи и кеш | 5 | 5 | 2 | 12 | 14 (уже 2) | backend-api-security |
| `content/questions/backend/api-observability-scale.json` | Observability и масштабирование | 5 | 4 | 3 | 12 | 14 (уже 2) | backend-api-security, observability-performance |
| `content/questions/backend/api-architecture.json` | Архитектура API и интеграции | 6 | 4 | 3 | 13 | 14 (уже 1) | backend-api-security |

## Волна 3. Данные и архитектура: Базы данных, Архитектура, System design, Инженерия

### databases: +52 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/databases/db-sql-basics.json` | SQL: JOIN, агрегаты и NULL | 4 | 4 | 1 | 9 | 14 (уже 5) | sql-databases |
| `content/questions/databases/db-sql-advanced.json` | Продвинутый SQL | 0 | 0 | 0 | 0 | 16 (уже 16) | sql-databases |
| `content/questions/databases/db-schema-design.json` | Моделирование данных | 6 | 4 | 1 | 11 | 14 (уже 3) | sql-databases |
| `content/questions/databases/db-indexes-plans.json` | Индексы и планы запросов | 2 | 4 | 1 | 7 | 14 (уже 7) | sql-databases, observability-performance |
| `content/questions/databases/db-transactions.json` | Транзакции, MVCC и блокировки | 4 | 3 | 2 | 9 | 14 (уже 5) | sql-databases |
| `content/questions/databases/db-scale-distributed.json` | Масштабирование и распределённые данные | 2 | 4 | 2 | 8 | 14 (уже 6) | sql-databases |
| `content/questions/databases/db-redis-mongo.json` | Redis, MongoDB и выбор хранилища | 2 | 4 | 2 | 8 | 14 (уже 6) | sql-databases |

### architecture: +64 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/architecture/arch-principles.json` | Принципы проектирования | 1 | 4 | 2 | 7 | 15 (уже 8) | architecture-patterns |
| `content/questions/architecture/arch-gof-creational.json` | Порождающие паттерны | 5 | 4 | 2 | 11 | 15 (уже 4) | architecture-patterns |
| `content/questions/architecture/arch-gof-structural.json` | Структурные паттерны | 4 | 4 | 2 | 10 | 14 (уже 4) | architecture-patterns |
| `content/questions/architecture/arch-gof-behavioral.json` | Поведенческие паттерны | 1 | 4 | 2 | 7 | 14 (уже 7) | architecture-patterns |
| `content/questions/architecture/arch-app-patterns.json` | Прикладные паттерны | 2 | 4 | 2 | 8 | 14 (уже 6) | architecture-patterns |
| `content/questions/architecture/arch-styles.json` | Архитектурные стили | 3 | 5 | 2 | 10 | 14 (уже 4) | architecture-patterns |
| `content/questions/architecture/arch-integrations-decisions.json` | Интеграции и архитектурные решения | 4 | 5 | 2 | 11 | 14 (уже 3) | architecture-patterns |

### system-design: +78 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/system-design/sd-methodology.json` | Методология system design | 3 | 5 | 3 | 11 | 15 (уже 4) | system-design |
| `content/questions/system-design/sd-web-products.json` | Веб-продукты и сервисы | 1 | 5 | 3 | 9 | 15 (уже 6) | system-design |
| `content/questions/system-design/sd-realtime-collab.json` | Realtime и совместная работа | 2 | 5 | 3 | 10 | 14 (уже 4) | system-design |
| `content/questions/system-design/sd-data-pipelines.json` | Данные, ленты и аналитика | 4 | 5 | 3 | 12 | 14 (уже 2) | system-design |
| `content/questions/system-design/sd-platform-multitenant.json` | Платформы и multi-tenant | 3 | 5 | 3 | 11 | 14 (уже 3) | system-design |
| `content/questions/system-design/sd-media-messaging.json` | Медиа, гео и доставка | 2 | 5 | 4 | 11 | 14 (уже 3) | system-design |
| `content/questions/system-design/sd-reliability-scale.json` | Надёжность и масштабирование | 5 | 5 | 4 | 14 | 14 (уже 0) | system-design |

### engineering: +72 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/engineering/qa-unit-integration.json` | Пирамида тестов и unit/integration | 0 | 4 | 2 | 6 | 13 (уже 7) | testing-quality |
| `content/questions/engineering/qa-frontend-testing.json` | Frontend-тесты: RTL, Playwright, a11y | 3 | 4 | 2 | 9 | 13 (уже 4) | testing-quality |
| `content/questions/engineering/qa-api-contracts.json` | API, контрактные тесты и TDD | 5 | 4 | 2 | 11 | 13 (уже 2) | testing-quality |
| `content/questions/engineering/qa-ci-pipelines.json` | CI-пайплайны и GitHub Actions | 4 | 3 | 3 | 10 | 13 (уже 3) | testing-quality, ci-cd-release |
| `content/questions/engineering/qa-cd-release.json` | CD, Docker и релизы | 0 | 4 | 3 | 7 | 12 (уже 5) | testing-quality, ci-cd-release |
| `content/questions/engineering/qa-git-collaboration.json` | Git, ветвление и code review | 4 | 4 | 3 | 11 | 12 (уже 1) | testing-quality |
| `content/questions/engineering/qa-observability.json` | Observability: логи, метрики, трейсы | 1 | 4 | 3 | 8 | 12 (уже 4) | testing-quality, observability-performance |
| `content/questions/engineering/qa-performance-quality.json` | Производительность и качество | 3 | 4 | 3 | 10 | 12 (уже 2) | testing-quality, observability-performance |

## Волна 4. English for IT и Behavioral

### english: +76 → 100

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/english/en-tenses.json` | Времена и аспекты | 3 | 4 | 3 | 10 | 15 (уже 5) | english-it |
| `content/questions/english/en-modals-conditionals.json` | Модальные глаголы и условные предложения | 5 | 4 | 3 | 12 | 15 (уже 3) | english-it |
| `content/questions/english/en-nouns-articles.json` | Существительные, артикли и количество | 5 | 4 | 3 | 12 | 14 (уже 2) | english-it |
| `content/questions/english/en-prepositions-connectors.json` | Предлоги и связки | 3 | 3 | 4 | 10 | 14 (уже 4) | english-it |
| `content/questions/english/en-verb-patterns.json` | Глагольные конструкции и лексика | 2 | 3 | 4 | 9 | 14 (уже 5) | english-it |
| `content/questions/english/en-interview-communication.json` | Коммуникация на собеседовании | 3 | 4 | 4 | 11 | 14 (уже 3) | english-it |
| `content/questions/english/en-tech-usage.json` | IT-лексика в контексте | 4 | 4 | 4 | 12 | 14 (уже 2) | english-it |

### behavioral: +28 → 40

| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `content/questions/behavioral/beh-self-intro.json` | Самопрезентация и мотивация | 3 | 3 | 2 | 8 | 10 (уже 2) | behavioral |
| `content/questions/behavioral/beh-project-impact.json` | Проекты и влияние | 2 | 3 | 2 | 7 | 10 (уже 3) | behavioral |
| `content/questions/behavioral/beh-conflicts-failures.json` | Конфликты, ошибки и инциденты | 1 | 3 | 2 | 6 | 10 (уже 4) | behavioral |
| `content/questions/behavioral/beh-leadership-growth.json` | Лидерство, менторство и рост | 2 | 2 | 3 | 7 | 10 (уже 3) | behavioral |

## Требования к новым вопросам

- Точно соблюдать количество по файлу и разбивку J/M/S; `level` = `junior` | `middle` | `senior`.
- `id` — уникальный kebab-case с префиксом трека (`js-`, `ts-`, `web-`, `react-`, `next-`, `css-`, `node-`, `api-`, `db-`, `arch-`, `sd-`, `qa-`, `beh-`, `en-`).
- `section` — id подтемы из таблицы; `topics` — ровно указанные в таблице кураторские темы (можно добавить ещё одну уместную тему, если вопрос действительно ей соответствует).
- `type`: `theory`, `output` (обязательны `code`, `options`, `correctOption`), `quiz` (обязательны `options`, `correctOption`), `design` (для system-design, с `rubric`), `behavioral`, `english` (обязательны `options`, `correctOption`).
- В каждом вопросе: `question`, `shortAnswer` (1–3 предложения), `answer` (Markdown, 600–1600 знаков: суть → механика/пример → trade-offs/ошибки), `pitfalls` (1–3), `followUps` (1–3), `tags` (2–5), `sources` (1–2 официальных/авторитетных URL), `verifiedAt: "2026-12"`, `mustKnow` (true у ~40–50% средних/сложных, у junior реже).
- Junior-вопросы — действительно базовые: определения, простые примеры, «что выведет код» на 3–5 строк, первое понимание механизма. Middle — уверенное применение и типичные ловушки. Senior — внутренности, trade-offs, архитектурные последствия, нетипичные случаи.
- Не дублировать существующие вопросы трека; проверять по ID/темам. Для CI/CD (engineering) глубина: пайплайны, кеш, матрицы, артефакты, окружения, секреты, OIDC, Docker multi-stage, canary/blue-green, feature flags, rollback, миграции без простоя, Git-стратегии, code review, supply chain.
- После генерации: `npm run content:validate` должен проходить; количество вопросов в треке обновляется в `src/lib/tracks.ts` только при завершении трека (в PR волны).

